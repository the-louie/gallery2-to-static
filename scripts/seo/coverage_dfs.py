#!/usr/bin/env python3
"""Line coverage of dfs.py by test_dfs.py with the standard library only (no coverage.py here).

Run: python3 scripts/seo/coverage_dfs.py [dfs|positions]   Prints the share of executed lines and the lines missed.
Branch coverage is not measured by this tool.
"""
import os
import sys
import trace
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
tracer = trace.Trace(count=True, trace=False)


def run():
    suite = unittest.defaultTestLoader.discover(HERE, pattern="test_" + (sys.argv[1] if len(sys.argv) > 1 else "dfs") + ".py")
    return unittest.TextTestRunner(stream=open(os.devnull, "w")).run(suite)


result = tracer.runfunc(run)
NAME = sys.argv[1] if len(sys.argv) > 1 else "dfs"
target = os.path.join(HERE, NAME + ".py")
hit = {line for (f, line) in tracer.results().counts if os.path.abspath(f) == target}
lines = {n for n in trace._find_executable_linenos(target) if n}
missed = sorted(lines - hit)
print(f"tests {result.testsRun}, failed {len(result.failures) + len(result.errors)}")
print(f"lines {len(lines) - len(missed)}/{len(lines)} = {100 * (len(lines) - len(missed)) / len(lines):.1f} %")
print("missed:", missed)
sys.exit(0 if result.wasSuccessful() else 1)
