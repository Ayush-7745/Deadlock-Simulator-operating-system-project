export const runBankersAlgorithm = (allocation, max, available) => {
    const numProcesses = allocation.length;
    const numResources = available.length;
    
    const need = [];
    for (let i = 0; i < numProcesses; i++) {
        need.push([]);
        for (let j = 0; j < numResources; j++) {
            need[i].push(max[i][j] - allocation[i][j]);
        }
    }

    const work = [...available];
    const finish = new Array(numProcesses).fill(false);
    const safeSequence = [];
    const logs = [];

    let count = 0;
    while (count < numProcesses) {
        let found = false;
        for (let i = 0; i < numProcesses; i++) {
            if (!finish[i]) {
                let canAllocate = true;
                for (let j = 0; j < numResources; j++) {
                    if (need[i][j] > work[j]) {
                        canAllocate = false;
                        break;
                    }
                }

                if (canAllocate) {
                    for (let j = 0; j < numResources; j++) {
                        work[j] += allocation[i][j];
                    }
                    safeSequence.push(`P${i}`);
                    finish[i] = true;
                    found = true;
                    count++;
                    logs.push(`[INFO] Process P${i} finished. Resources released.`);
                }
            }
        }

        if (!found) {
            logs.push(`[WARNING] System is in an unsafe state!`);
            return {
                need,
                isSafe: false,
                safeSequence: [],
                logs
            };
        }
    }

    logs.push(`[SUCCESS] System is in a safe state.`);
    return {
        need,
        isSafe: true,
        safeSequence,
        logs
    };
};

export const detectDeadlock = (allocation, request, available) => {
    const numProcesses = allocation.length;
    const numResources = available.length;

    const work = [...available];
    const finish = new Array(numProcesses).fill(false);
    const logs = [];

    for (let i = 0; i < numProcesses; i++) {
        let hasAllocation = false;
        for (let j = 0; j < numResources; j++) {
            if (allocation[i][j] !== 0) {
                hasAllocation = true;
                break;
            }
        }
        if (!hasAllocation) {
            finish[i] = true;
        }
    }

    let count = finish.filter(f => f).length;
    let found = true;

    while (found && count < numProcesses) {
        found = false;
        for (let i = 0; i < numProcesses; i++) {
            if (!finish[i]) {
                let canAllocate = true;
                for (let j = 0; j < numResources; j++) {
                    if (request[i][j] > work[j]) {
                        canAllocate = false;
                        break;
                    }
                }

                if (canAllocate) {
                    for (let j = 0; j < numResources; j++) {
                        work[j] += allocation[i][j];
                    }
                    finish[i] = true;
                    found = true;
                    count++;
                    logs.push(`[INFO] Process P${i} can proceed.`);
                }
            }
        }
    }

    const deadlockedProcesses = [];
    for (let i = 0; i < numProcesses; i++) {
        if (!finish[i]) {
            deadlockedProcesses.push(i);
        }
    }

    if (deadlockedProcesses.length > 0) {
        logs.push(`[WARNING] Deadlock detected among processes: ${deadlockedProcesses.map(i => `P${i}`).join(', ')}`);
        return { hasDeadlock: true, deadlockedProcesses, logs };
    }

    logs.push(`[SUCCESS] No deadlock detected.`);
    return { hasDeadlock: false, deadlockedProcesses: [], logs };
};

export const recoverSystem = (allocation, request, available, deadlockedProcesses) => {
    let newAllocation = JSON.parse(JSON.stringify(allocation));
    let newRequest = JSON.parse(JSON.stringify(request));
    let newAvailable = [...available];
    const logs = [];
    let terminatedProcesses = [];

    let currentDeadlocked = [...deadlockedProcesses];

    for (let p of deadlockedProcesses) {
        if (currentDeadlocked.length === 0) break;

        logs.push(`[ACTION] Terminating process P${p} to recover from deadlock.`);
        terminatedProcesses.push(p);

        for (let j = 0; j < newAvailable.length; j++) {
            newAvailable[j] += newAllocation[p][j];
            newAllocation[p][j] = 0;
            newRequest[p][j] = 0;
        }
        logs.push(`[INFO] Resources released by P${p}.`);

        const check = detectDeadlock(newAllocation, newRequest, newAvailable);
        currentDeadlocked = check.deadlockedProcesses;
        
        if (!check.hasDeadlock) {
            logs.push(`[SUCCESS] System restored to a safe state.`);
            break;
        }
    }

    return {
        allocation: newAllocation,
        request: newRequest,
        available: newAvailable,
        terminatedProcesses,
        logs
    };
};
