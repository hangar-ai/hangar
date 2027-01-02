"""The steps of a run, some of them beside the others (the box's side, for remote.py).

Two things take a check's time: compiling, and running what was compiled. The second needs no compiler, so it need not hold the
first back. A step that says `"beside": True` goes on while the steps after it run: whole, or, for a `cargo test` step, once its
programs are built (flaky.py). The steps are otherwise one after the other, in their order, so **a lane never compiles twice at
once**.

- `"compiles": [crates]`: what a step compiles that weighs (rustc takes 5 to 7 GB for hangar-core). The test programs of these
  crates do not run meanwhile: those of the step before wait for its end, and the step waits for the ones that already run.
- A `cargo test` step waits for the programs of the one before it.
- **What is said** is never mixed: the step in front is read as it comes, one beside it is kept, then given whole under its name
  when the one in front ends, and as it comes from there.
- **A red one stops the others at once** (not with `keep_going`), and is read last. The one it stopped is said, and has no code.
- **A program that failed runs once more alone** (flaky.py): the step in front is held still meanwhile, its compilers too.

No machine and no cargo needed: python3 -B -m unittest discover -s scripts/remote/tests. Python 3.8 syntax (the box's).
"""
import contextlib
import os
import signal
import subprocess
import sys
import threading
import time

import flaky

# How long a stopped step has to end by itself, then what it started, before they are killed.
STEP_ENDS_S, REST_ENDS_S = 10, 2


def signal_group(pid, sig):
    """False once nothing is left of the group."""
    try:
        os.killpg(pid, sig)
        return True
    except ProcessLookupError:
        return False
    except PermissionError:
        return True


def end_groups(pids, over):
    """Ends steps with everything they started: TERM to each whole group (CONT too: one may be held still), then KILL to what is
    left of it. `over(pid)`: whether the step itself has ended."""
    until = {pid: time.time() + STEP_ENDS_S for pid in pids if signal_group(pid, signal.SIGTERM) and signal_group(pid, signal.SIGCONT)}
    while until:
        for pid in list(until):
            if over(pid):
                until[pid] = min(until[pid], time.time() + REST_ENDS_S)
            if not signal_group(pid, 0):
                del until[pid]
            elif time.time() >= until[pid]:
                signal_group(pid, signal.SIGKILL)
                del until[pid]
        if until:
            time.sleep(0.05)


def gone(pid):
    """Whether the child `pid` is over, while another thread waits for it: its code is that thread's to read."""
    try:
        with open("/proc/{}/stat".format(pid), encoding="utf-8") as f:
            return f.read().rpartition(")")[2].split()[:1] == ["Z"]
    except OSError:
        return True


def reaped(pid):
    """The same for a signal's handler, that takes it off its group too when nobody else does: the wait() the signal interrupts
    goes on only after it. (Not Popen.poll(): that wait() holds its lock, and poll() then always says that it runs.)"""
    with contextlib.suppress(ChildProcessError):
        os.waitpid(pid, os.WNOHANG)
    return gone(pid)


class Beside:
    """A step that goes on while others run: its processes, its result, and what it says, kept until it is shown."""

    def __init__(self, at, step, began):
        self.at, self.step, self.name, self.began = at, step, step["name"], began
        self.procs, self.kept, self.live, self.lock = set(), [], False, threading.Lock()
        self.code, self.flaky, self.s, self.cut, self.tests = None, [], 0, False, None
        self.thread = None

    def put(self, stream, raw):
        with self.lock:
            if self.live:
                flaky.pass_on(stream, raw)
            else:
                self.kept.append((stream, raw))

    def say(self, text):
        self.put(sys.stderr, "[rbuild-box] {}\n".format(text).encode("utf-8", "surrogateescape"))

    def show(self, say):
        """What it said so far, under its name, then what it says as it comes. The line begins as a step's own does: the PC
        reads there which step the next ones are of (RedTargets)."""
        with self.lock:
            if self.live:
                return
            say("{}: {} (beside the steps after it)".format(self.name, " ".join(self.step["argv"])))
            for stream, raw in self.kept:
                flaky.pass_on(stream, raw)
            self.kept, self.live = [], True

    def over(self):
        """It has its code. (Its thread may still be stopping the others: a red one is not to be taken for one that runs.)"""
        return self.code is not None

    @contextlib.contextmanager
    def pipes(self):
        """Where its processes write: {"stdout", "stderr"} for Popen, read until the last of them is over. What a step left
        behind may keep them open: a second after the end, no more is read."""
        ends, readers = {}, []
        for name, stream in (("stdout", sys.stdout), ("stderr", sys.stderr)):
            out, ends[name] = os.pipe()
            readers.append(threading.Thread(target=self.read, args=(out, stream), daemon=True))
            readers[-1].start()
        try:
            yield ends
        finally:
            for end in ends.values():
                os.close(end)
            for reader in readers:
                reader.join(1)

    def read(self, out, stream):
        with os.fdopen(out, "rb") as pipe:
            for raw in iter(pipe.readline, b""):
                self.put(stream, raw)


class Together:
    def __init__(self, steps, spawn, say, keep_going=False, each=lambda: None):
        """`spawn(step)`: how it is started (Popen's words). `each()`: called at each step's start."""
        self.steps, self.spawn, self.say, self.keep_going, self.each = steps, spawn, say, keep_going, each
        self.besides, self.done, self.red = [], {}, []
        self.front, self.front_step, self.still = set(), None, False  # the processes in front; whether they are held still
        self.lock, self.stopping = threading.RLock(), False

    # ---------------------------------------------------------------------------------------- what stops them
    def stop(self):
        """The whole run, from a signal's handler."""
        self.stopping = True
        end_groups([p.pid for procs in [self.front] + [b.procs for b in self.besides] for p in list(procs)], reaped)

    def on_front(self):
        """What flaky.py tells of the processes it starts: (those that run now), each time that changes; None, or nothing, at the end."""
        def told(*procs):
            with self.lock:
                self.front = {p for p in procs if p}
                if self.still or self.red_beside():
                    for p in self.front:
                        signal_group(p.pid, signal.SIGSTOP if self.still else signal.SIGTERM)
        return told

    def red_beside(self):
        return not self.keep_going and any(b.code for b in self.besides)

    def alone(self, beside):
        """Nothing else runs on the lane from now to the step's verdict (verdict): what is in front is held still."""
        with self.lock:
            self.still = True
            for p in self.front:
                signal_group(p.pid, signal.SIGSTOP)
        beside.show(self.say)
        return contextlib.nullcontext()

    def verdict(self, beside, code, found):
        """A step beside is over: red, it stops the one in front; else what was held still goes on."""
        with self.lock:
            beside.code, beside.flaky = code, found
            was_still, self.still = self.still, False
            front = list(self.front)
            stops = self.red_beside() and not beside.cut
            if was_still and front and not stops:
                self.say("{}: {} (goes on)".format(self.front_step["name"], " ".join(self.front_step["argv"])))
                for p in front:
                    signal_group(p.pid, signal.SIGCONT)
        if stops:
            end_groups([p.pid for p in front], gone)

    # ---------------------------------------------------------------------------------------- the steps beside
    def start_beside(self, beside, job):
        """`job(beside)` -> (code, flaky), in a thread."""
        def work():
            try:
                code, found = job(beside)
            except Exception as e:  # nobody knows how it went: not green
                beside.say("{}: could not be run: {!r}".format(beside.name, e))
                code, found = 101, []
            beside.s = round(time.time() - beside.began, 1)
            self.verdict(beside, code, found)

        self.besides.append(beside)
        beside.thread = threading.Thread(target=work, daemon=True)
        beside.thread.start()

    def whole(self, beside):
        """A step that is not a test, from its start to its end."""
        with beside.pipes() as ends:
            proc = subprocess.Popen(beside.step["argv"], **{**self.spawn(beside.step), **ends})
            beside.procs.add(proc)
            code = proc.wait()
            beside.procs.discard(proc)
        return code, []

    def programs(self, beside):
        def told(*procs):
            beside.procs = {p for p in procs if p}
            if self.stopping or beside.cut:
                for p in list(beside.procs):
                    signal_group(p.pid, signal.SIGTERM)

        with beside.pipes() as ends:
            code, found, _ = beside.tests.run(beside.say, told, lambda: self.alone(beside), **{**self.spawn(beside.step), **ends})
        return code, found

    def settle(self, wait=lambda beside: False):
        """Gives what is over, in the steps' order; and for what must be over (`wait`), its words as they come until then.
        Whether the run goes on."""
        for b in self.besides:
            if b.at in self.done:
                continue
            if not b.over() and wait(b):
                b.show(self.say)
                if b.tests:
                    b.tests.hold([])
                while not b.over():
                    if self.red_beside():
                        break
                    b.thread.join(0.2)
            if b.over():
                b.thread.join()
                if not b.cut:
                    b.show(self.say)
                    self.finished(b.at, b.name, b.code, b.s, b.flaky)
        if self.red_beside():
            self.cut_besides()
        return self.keep_going or not self.red

    def cut_besides(self):
        """Stops those that still run: another one is red."""
        with self.lock:
            left = [b for b in self.besides if not b.over()]
            for b in left:
                b.cut = True
        end_groups([p.pid for b in left for p in list(b.procs)], gone)
        for b in left:
            b.thread.join()
            self.done[b.at] = None
        # One that ended meanwhile: green, its words would come after the red ones, and it has none to say.
        for b in self.besides:
            if b.at not in self.done:
                if b.code:
                    b.show(self.say)
                self.finished(b.at, b.name, b.code, b.s, b.flaky)
        for b in left:
            self.say("{} stopped before its end: {} is red".format(b.name, ", ".join(self.red)))

    def finished(self, at, name, code, s, found):
        self.done[at] = {"name": name, "code": code, "s": s, **({"flaky": found} if found else {})}
        if code:
            self.red.append(name)
            self.code = self.code or code

    # ---------------------------------------------------------------------------------------- the steps in front
    def run(self):
        """-> (the steps that ended, in their order, the first red one's code or 0)."""
        self.code = 0
        for at, step in enumerate(self.steps):
            tests, heavy = flaky.is_test_step(step["argv"]), step.get("compiles") or []
            if not self.settle(lambda b: b.tests and (tests or b.tests.of(heavy) and b.tests.held != heavy)):
                break
            for b in self.besides:  # those kept back for the step before
                if b.tests and not heavy:
                    b.tests.hold([])
            self.front_step = step
            self.say("{}: {}".format(step["name"], " ".join(step["argv"])))
            self.each()
            began = time.time()
            if tests:
                go_on = self.test(at, step, began)
                self.on_front()(None)  # what runs of its programs is the step beside's now
            elif step.get("beside") and at + 1 < len(self.steps):
                self.start_beside(Beside(at, step, began), self.whole)
                continue
            else:
                proc = subprocess.Popen(step["argv"], **self.spawn(step))
                told = self.on_front()
                told(proc)
                code = proc.wait()
                told(None)
                go_on = self.front_over(at, step, code, began, [])
            if not go_on:
                break
        else:
            self.settle(lambda b: True)
        if self.red and not self.keep_going:
            self.cut_besides()
        done = [self.done[at] for at in sorted(self.done) if self.done[at]]
        if not self.code and len(done) < len(self.steps):  # never green by an oversight: each step has its code, or one is red
            self.say("no result for a step: this run is not green")
            self.code = 101
        return done, self.code

    def test(self, at, step, began):
        built = flaky.built(step["argv"], self.say, self.on_front(), **self.spawn(step))
        if built.result is not None:  # it is over: the build failed, or cargo ran the programs itself
            code, found, _ = built.result
            return self.front_over(at, step, code, began, found)
        if step.get("beside") and at + 1 < len(self.steps):
            if not self.front_over(at, step, None, began, []):
                return False
            beside, after = Beside(at, step, began), self.steps[at + 1].get("compiles") or []
            beside.tests, built.beside = built, True
            # Those the next step keeps from running, and that it compiles (the tests that watch a clock wait for its end: flaky.py):
            # unless they are all there is, and then that step waits.
            built.hold([] if built.only(after) else after)
            self.start_beside(beside, self.programs)
            return True
        code, found, _ = built.run(self.say, self.on_front(), **self.spawn(step))
        return self.front_over(at, step, code, began, found)

    def front_over(self, at, step, code, began, found):
        """The step in front ended (`code` None: what follows of it goes beside). Whether the run goes on."""
        with self.lock:
            cut = self.red_beside()
        if cut:  # stopped for a red one: its own code says nothing
            self.settle()
            self.say("{} stopped before its end: {} is red".format(step["name"], ", ".join(self.red)))
            return False
        if code is None:
            return True
        self.finished(at, step["name"], code, round(time.time() - began, 1), found)
        return self.keep_going or not code
