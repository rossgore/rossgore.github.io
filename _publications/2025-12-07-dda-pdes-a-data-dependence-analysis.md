---
title: "DDA-PDES: A Data-Dependence Analysis Parallel Discrete-Event Simulation Framework for Event-Level Parallelization of General-Purpose DES Models"
collection: publications
category: conferences
topics: [simulation]
permalink: /publication/2025-dda-pdes-a-data-dependence-analysis
excerpt: 'This paper presents a parallel discrete-event simulation framework that uses data-dependence analysis to execute events in parallel.'
date: 2025-12-07
venue: '2025 Winter Simulation Conference (WSC)'
paperurl: 'https://doi.org/10.1109/wsc68292.2025.11338887'
citation: 'Erik J Jensen, James F Leathrum, Christopher J Lynch, Katherine Smith, Ross Gore (2025). "DDA-PDES: A Data-Dependence Analysis Parallel Discrete-Event Simulation Framework for Event-Level Parallelization of General-Purpose DES Models." <i>2025 Winter Simulation Conference (WSC)</i>. 2075-2086.'
---
Utilizing data-dependence analysis (DDA) in parallel discrete-event simulation (PDES) to find event-level parallelism, we present the DDA-PDES framework as an alternative to spatial-decomposition (SD) PDES. DDA-PDES uses a pre-computed Independence Time Limit (ITL) table to efficiently identify events in the pending-event set that are ready for execution, in a shared-memory-parallel simulation engine. Experiments with AMD, Qualcomm, and Intel platforms using several packet-routing network models and a PHOLD benchmark model demonstrate speedup of up to 8.82 x and parallel efficiency of up to 0.91. In contrast with DDA-PDES, experiments with similar network models in ROSS demonstrate that SD-PDES cannot speed up the packet-routing models without degradation to routing efficacy. Our results suggest DDA-PDES is an effective method for parallelizing discrete-event simulation models that are computationally intensive, and may be superior to traditional PDES methods for spatially-decomposed models with challenging communication requirements.
