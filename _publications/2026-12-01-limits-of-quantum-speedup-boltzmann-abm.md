---
title: "The Limits of Quantum Speedup in Agent-Based Simulation: A Boltzmann Opinion Model Case Study"
collection: publications
category: conferences
topics: [quantum, simulation, social]
permalink: /publication/2026-limits-of-quantum-speedup-boltzmann-abm
excerpt: 'This paper examines when quantum computing can accelerate agent-based simulations through a Boltzmann opinion model case study.'
date: 2026-12-01
venue: 'Proceedings of the 2026 Winter Simulation Conference'
paperurl: '/files/quantum_speedup_boltzman_abm.pdf'
citation: 'Jacob Bringewatt, Arie Croitoru, Ross Gore, Michael Jarret, William G. Kennedy, Andrew Maciejunes, and Maxim A. Malikov (2026). "The Limits of Quantum Speedup in Agent-Based Simulation: A Boltzmann Opinion Model Case Study." <i>Proceedings of the 2026 Winter Simulation Conference</i>.'
---
Agent-based modelers are increasingly asked whether quantum computing can accelerate their simulations. The answer depends on which algorithms are considered as benchmarks. Recasting a simulation problem into quantum-compatible form exposes it to a rich body of classical algorithms that must be evaluated before any claim of quantum advantage can be made. We demonstrate this through a Boltzmann opinion model whose energy landscape maps onto the spike problem from adiabatic quantum computation. Simulated annealing, the most natural classical baseline, fails to efficiently find the global optimum due to a resistance barrier. Path integral Monte Carlo, a quantum-inspired classical algorithm, efficiently reaches it. Adiabatic quantum computation matches this performance in polynomial regimes but both transition to superpolynomial cost as spike height increases. The apparent quantum advantage over simulated annealing is not intrinsically quantum. It is available to any algorithm that exploits the symmetric structure of the energy landscape.
