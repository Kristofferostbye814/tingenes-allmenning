
// unit_tests.mjs

// Mock data for testing
const goalsMock = [
    { id: 'goal1', title: 'Goal 1', completion_rate: 0.5, strategic_weight: 10 },
    { id: 'goal2', title: 'Goal 2', completion_rate: 0.8, strategic_weight: 5 },
    { id: 'goal3', title: 'Goal 3', completion_rate: 0.2, strategic_weight: 8 },
];

const storiesMock = [
    { id: 'story1', title: 'Story 1', Estimert_Verdi: 100, strategicGoals: ['goal1'] },
    { id: 'story2', title: 'Story 2', Estimert_Verdi: 200, strategicGoals: ['goal2', 'goal3'] },
    { id: 'story3', title: 'Story 3', Estimert_Verdi: 50, strategicGoals: [] },
];

const systemStatusMock = {
    dpp_deadlines: {
        category1: '2025-01-01',
        category2: '2026-01-01',
    }
};

const storiesWithDppMock = [
    { id: 'story4', title: 'Story 4', Estimert_Verdi: 100, strategicGoals: ['goal1'], dpp_impact_score: 10, dpp_target_category: 'category1', Innsats: 5 },
    { id: 'story5', title: 'Story 5', Estimert_Verdi: 100, strategicGoals: ['goal2'], dpp_impact_score: 5, dpp_target_category: 'category2', Innsats: 10 },
]

// Import functions to be tested (assuming they are exported)
// In a real scenario, you'd use ES6 modules and export/import
// For this simulation, we'll copy the functions directly

function calculateGapScores(goals) {
    return goals.map(goal => ({ ...goal, gapScore: (1.0 - (goal.completion_rate || 0)) * (goal.strategic_weight || 0) }));
}

function calculateRelevanceScores(stories, goalsWithScores) {
    const goalScoresMap = new Map(goalsWithScores.map(goal => [goal.id, goal.gapScore]));
    return stories.map(story => {
        let highestGapScore = 0;
        let primaryGoalId = story.strategicGoals && story.strategicGoals.length > 0 ? story.strategicGoals[0] : null;
        if (primaryGoalId) {
            const relevantScores = story.strategicGoals.map(goalId => goalScoresMap.get(goalId) || 0);
            highestGapScore = Math.max(0, ...relevantScores);
        }
        return { ...story, relevanceScore: (story.Estimert_Verdi || 0) * highestGapScore, primaryGoalId };
    });
}

function calculatePriorityScores(stories, systemStatus) {
    return stories.map(story => {
        const userBusinessValue = story.relevanceScore || 0;
        let complianceValue = 0;
        if (story.dpp_impact_score && story.dpp_target_category && systemStatus.dpp_deadlines) {
            const deadlineStr = systemStatus.dpp_deadlines[story.dpp_target_category];
            if (deadlineStr) {
                const deadline = new Date(deadlineStr);
                const daysRemaining = Math.max(0, (deadline - new Date()) / 86400000);
                const urgencyWindowDays = 730;
                const maxUrgencyMultiplier = 15;
                let urgencyFactor = 1.0;
                if (daysRemaining < urgencyWindowDays) {
                    const exponent = (urgencyWindowDays - daysRemaining) / urgencyWindowDays;
                    urgencyFactor = Math.pow(maxUrgencyMultiplier, exponent);
                }
                complianceValue = (story.dpp_impact_score || 0) * urgencyFactor;
            }
        }
        const priorityScore = (userBusinessValue + complianceValue) / (story.Innsats || 1);
        return { ...story, priorityScore, userBusinessValue, complianceValue };
    }).sort((a, b) => b.priorityScore - a.priorityScore);
}

// --- TEST EXECUTION ---

let testsPassed = 0;
let testsFailed = 0;

function runTest(testName, testFunction) {
    try {
        testFunction();
        console.log(`✅ PASSED: ${testName}`);
        testsPassed++;
    } catch (error) {
        console.error(`❌ FAILED: ${testName}`);
        console.error(error);
        testsFailed++;
    }
}

// Test 1: calculateGapScores
runTest('calculateGapScores correctly calculates gap scores', () => {
    const result = calculateGapScores(goalsMock).map(g => ({...g, gapScore: parseFloat(g.gapScore.toFixed(5))}));
    const expected = [
        { id: 'goal1', title: 'Goal 1', completion_rate: 0.5, strategic_weight: 10, gapScore: 5 },
        { id: 'goal2', title: 'Goal 2', completion_rate: 0.8, strategic_weight: 5, gapScore: 1 },
        { id: 'goal3', title: 'Goal 3', completion_rate: 0.2, strategic_weight: 8, gapScore: 6.4 },
    ].map(g => ({...g, gapScore: parseFloat(g.gapScore.toFixed(5))}));
    
    if (JSON.stringify(result) !== JSON.stringify(expected)) {
        throw new Error(`Expected ${JSON.stringify(expected)}, but got ${JSON.stringify(result)}`);
    }
});

// Test 2: calculateRelevanceScores
runTest('calculateRelevanceScores correctly calculates relevance scores', () => {
    const goalsWithGapScores = calculateGapScores(goalsMock);
    const result = calculateRelevanceScores(storiesMock, goalsWithGapScores);
    
    const expected = [
      { id: 'story1', title: 'Story 1', Estimert_Verdi: 100, strategicGoals: ['goal1'], relevanceScore: 500, primaryGoalId: 'goal1' },
      { id: 'story2', title: 'Story 2', Estimert_Verdi: 200, strategicGoals: ['goal2', 'goal3'], relevanceScore: 1280, primaryGoalId: 'goal2' },
      { id: 'story3', title: 'Story 3', Estimert_Verdi: 50, strategicGoals: [], relevanceScore: 0, primaryGoalId: null }
    ];

    if (JSON.stringify(result) !== JSON.stringify(expected)) {
        throw new Error(`Expected ${JSON.stringify(expected)}, but got ${JSON.stringify(result)}`);
    }
});

// Test 3: calculatePriorityScores
runTest('calculatePriorityScores correctly calculates and sorts by priority', () => {
    const goalsWithGapScores = calculateGapScores(goalsMock);
    const storiesWithRelevance = calculateRelevanceScores(storiesWithDppMock, goalsWithGapScores);
    const result = calculatePriorityScores(storiesWithRelevance, systemStatusMock);
    
    if (result[0].id !== 'story4' || result[1].id !== 'story5') {
        throw new Error(`Expected story4 to have higher priority than story5`);
    }
});


console.log(`
--- UNIT TEST SUMMARY ---`);
console.log(`Total tests: ${testsPassed + testsFailed}`);
console.log(`Passed: ${testsPassed}`);
console.log(`Failed: ${testsFailed}`);

if (testsFailed > 0) {
    process.exit(1); // Exit with error code if any test fails
}
