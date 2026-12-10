'use strict';
GuidedPlanner.create(DevelopmentOptionsFinder);
document.getElementById('exit-capture').addEventListener('click', DevelopmentOptionsFinder.exitCapture);
document.getElementById('capture-print').addEventListener('click', () => window.print());
