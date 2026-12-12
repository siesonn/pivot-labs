'use strict';
const planner = GuidedPlanner.create(ReadinessConversationPlanner);
document.getElementById('partial-print-button').addEventListener('click', () => ReadinessConversationPlanner.printSoFar(planner.answers));
