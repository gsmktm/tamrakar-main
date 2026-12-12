OPENQASM 2.0;
include "qelib1.inc";

qreg q[2];
creg c[2];

// Create a Bell state
h q[0];
cx q[0], q[1];

// Measure both qubits
measure q[0] -> c[0];
measure q[1] -> c[1];
