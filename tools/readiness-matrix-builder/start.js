'use strict';
const planner = GuidedPlanner.create(ReadinessMatrixBuilder);
document.getElementById('partial-print-button').addEventListener('click', () => ReadinessMatrixBuilder.printSoFar(planner.answers));
