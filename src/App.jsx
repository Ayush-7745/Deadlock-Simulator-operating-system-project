import React, { useState, useCallback, useRef, useEffect } from 'react';
import { runBankersAlgorithm, detectDeadlock, recoverSystem } from './algorithms/bankerAlgorithm';
import { motion } from 'framer-motion';
import Sidebar from './components/Sidebar';
import GraphPanel from './components/GraphPanel';
import LogPanel from './components/LogPanel';
import { Cpu, AlertTriangle } from 'lucide-react';

function App() {
  const [numProcesses, setNumProcesses] = useState(3);
  const [numResources, setNumResources] = useState(3);
  
  const [allocation, setAllocation] = useState([
    [0, 1, 0],
    [2, 0, 0],
    [3, 0, 2]
  ]);
  
  const [max, setMax] = useState([
    [7, 5, 3],
    [3, 2, 2],
    [9, 0, 2]
  ]);

  const [request, setRequest] = useState([
    [0, 0, 0],
    [2, 0, 2],
    [0, 0, 0]
  ]);
  
  const [available, setAvailable] = useState([3, 3, 2]);

  const [logs, setLogs] = useState([]);
  const [deadlockedProcesses, setDeadlockedProcesses] = useState([]);
  const [terminatedProcesses, setTerminatedProcesses] = useState([]);
  const [systemState, setSystemState] = useState(null);
  const [selectedProcess, setSelectedProcess] = useState(null);

  // Animation and Safe Sequence States
  const [safeSequence, setSafeSequence] = useState(null);
  const [activeProcessInSequence, setActiveProcessInSequence] = useState(null);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [isSimulating, setIsSimulating] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  
  const isPausedRef = useRef(false);
  const speedRef = useRef(1);
  const isSimulatingRef = useRef(false);

  useEffect(() => { speedRef.current = playbackSpeed; }, [playbackSpeed]);

  const addLog = (msg) => {
    setLogs(prev => [...prev, { id: Date.now() + Math.random(), text: msg }]);
  };

  const customSleep = async (baseMs) => {
    let ms = baseMs / speedRef.current;
    let elapsed = 0;
    while (elapsed < ms) {
      if (!isSimulatingRef.current) throw new Error('Simulation stopped');
      if (!isPausedRef.current) {
        await new Promise(resolve => setTimeout(resolve, 50));
        elapsed += 50;
      } else {
        await new Promise(resolve => setTimeout(resolve, 50));
      }
    }
  };

  const stopSimulation = () => {
    isSimulatingRef.current = false;
    setIsSimulating(false);
    setActiveProcessInSequence(null);
    setSelectedProcess(null);
    setIsPaused(false);
    isPausedRef.current = false;
  };

  const handleGenerateSample = () => {
    stopSimulation();
    setSafeSequence(null);
    setAllocation([[0,1,0], [2,0,0], [3,0,2]]);
    setMax([[7,5,3], [3,2,2], [9,0,2]]);
    setRequest([[0,0,0], [2,0,2], [0,0,0]]);
    setAvailable([3,3,2]);
    setNumProcesses(3);
    setNumResources(3);
    setLogs([{ id: Date.now(), text: '[INFO] Sample data loaded.' }]);
    setDeadlockedProcesses([]);
    setTerminatedProcesses([]);
    setSystemState(null);
  };

  const handleRunBanker = async () => {
    if (isSimulating) return;
    
    try {
      stopSimulation();
      addLog('[INFO] Calculating Safe Sequence...');
      const res = runBankersAlgorithm(allocation, max, available);
      
      if (res.isSafe) {
        setSafeSequence(res.safeSequence);
        setSystemState('safe');
        setIsSimulating(true);
        isSimulatingRef.current = true;
        isPausedRef.current = false;
        setIsPaused(false);
        
        let currentAllocation = JSON.parse(JSON.stringify(allocation));
        let currentRequest = JSON.parse(JSON.stringify(request));
        let currentAvailable = [...available];

        for (let i = 0; i < res.safeSequence.length; i++) {
          if (!isSimulatingRef.current) break;
          const pLabel = res.safeSequence[i];
          const pIndex = parseInt(pLabel.substring(1));
          
          setActiveProcessInSequence(pIndex);
          setSelectedProcess(pIndex);
          addLog(`[ACTION] Evaluating ${pLabel} in sequence...`);
          await customSleep(800);
          
          // 1. Process requests needed resources
          let needed = [];
          for(let j=0; j<numResources; j++){
            needed[j] = max[pIndex][j] - currentAllocation[pIndex][j];
            currentRequest[pIndex][j] = needed[j];
          }
          setRequest([...currentRequest]);
          addLog(`[INFO] ${pLabel} requesting its remaining needed resources.`);
          await customSleep(1000);
          
          // 3. Resource allocated
          for(let j=0; j<numResources; j++){
            currentAvailable[j] -= needed[j];
            currentAllocation[pIndex][j] += needed[j];
            currentRequest[pIndex][j] = 0;
          }
          setAvailable([...currentAvailable]);
          setAllocation([...currentAllocation]);
          setRequest([...currentRequest]);
          addLog(`[SUCCESS] Resources available. Allocated to ${pLabel}.`);
          await customSleep(1000);
          
          // 6. Process executes
          addLog(`[INFO] ${pLabel} is now executing to completion...`);
          await customSleep(1500);
          
          // 7. Process completes, resources released
          for(let j=0; j<numResources; j++){
            currentAvailable[j] += currentAllocation[pIndex][j];
            currentAllocation[pIndex][j] = 0;
          }
          setAvailable([...currentAvailable]);
          setAllocation([...currentAllocation]);
          addLog(`[SUCCESS] ${pLabel} completed execution and released all its resources.`);
          await customSleep(1000);
        }
        
        if (isSimulatingRef.current) {
          addLog(`[SUCCESS] Banker's Algorithm verified all processes complete safely.`);
          stopSimulation();
        }

      } else {
        setSafeSequence([]);
        setSystemState('unsafe');
        res.logs.forEach(l => addLog(l));
      }
    } catch (err) {
      if (err.message !== 'Simulation stopped') {
        addLog(`[ERROR] ${err.message}`);
      } else {
        addLog(`[INFO] Simulation was stopped by user.`);
      }
    }
  };

  const handleStopSimulation = () => {
    stopSimulation();
    addLog(`[INFO] Simulation stopped.`);
  };

  const togglePause = () => {
    setIsPaused(!isPaused);
    isPausedRef.current = !isPaused;
  };

  const handleDetectDeadlock = () => {
    stopSimulation();
    try {
      addLog('[INFO] Running Deadlock Detection...');
      const res = detectDeadlock(allocation, request, available);
      res.logs.forEach(l => addLog(l));
      
      if (res.hasDeadlock) {
        setDeadlockedProcesses(res.deadlockedProcesses);
        setSystemState('deadlock');
      } else {
        setDeadlockedProcesses([]);
        setSystemState('safe');
      }
    } catch (err) {
      addLog(`[ERROR] ${err.message}`);
    }
  };

  const handleRecover = async () => {
    stopSimulation();
    if (deadlockedProcesses.length === 0) {
      addLog('[INFO] No deadlock to recover from.');
      return;
    }
    
    addLog('[INFO] Initiating visual recovery...');
    setSystemState('recovering');

    let currentAllocation = JSON.parse(JSON.stringify(allocation));
    let currentRequest = JSON.parse(JSON.stringify(request));
    let currentAvailable = [...available];
    let currentDeadlocked = [...deadlockedProcesses];
    let newlyTerminated = [...terminatedProcesses];

    for (let p of currentDeadlocked) {
      if (currentDeadlocked.length === 0) break;

      addLog(`[ACTION] Terminating process P${p} to recover from deadlock.`);
      newlyTerminated.push(p);
      setTerminatedProcesses([...newlyTerminated]);

      // Release resources
      for (let j = 0; j < currentAvailable.length; j++) {
          currentAvailable[j] += currentAllocation[p][j];
          currentAllocation[p][j] = 0;
          currentRequest[p][j] = 0;
      }
      
      setAllocation([...currentAllocation]);
      setRequest([...currentRequest]);
      setAvailable([...currentAvailable]);
      addLog(`[INFO] Resources released by P${p}.`);

      await new Promise(resolve => setTimeout(resolve, 1500));

      const check = detectDeadlock(currentAllocation, currentRequest, currentAvailable);
      currentDeadlocked = check.deadlockedProcesses;
      setDeadlockedProcesses(currentDeadlocked);
      
      if (!check.hasDeadlock) {
          addLog(`[SUCCESS] System restored to a safe state.`);
          setSystemState('recovered');
          break;
      }
    }
  };

  const handleReset = () => {
    stopSimulation();
    setSafeSequence(null);
    setAllocation(Array(numProcesses).fill(Array(numResources).fill(0)));
    setMax(Array(numProcesses).fill(Array(numResources).fill(0)));
    setRequest(Array(numProcesses).fill(Array(numResources).fill(0)));
    setAvailable(Array(numResources).fill(0));
    setLogs([]);
    setDeadlockedProcesses([]);
    setTerminatedProcesses([]);
    setSystemState(null);
  };

  return (
    <div className="flex h-screen w-full bg-slate-50 text-slate-800 overflow-hidden font-sans">
      <Sidebar 
        numProcesses={numProcesses}
        numResources={numResources}
        setNumProcesses={setNumProcesses}
        setNumResources={setNumResources}
        allocation={allocation}
        setAllocation={setAllocation}
        max={max}
        setMax={setMax}
        request={request}
        setRequest={setRequest}
        available={available}
        setAvailable={setAvailable}
        onGenerateSample={handleGenerateSample}
        onRunBanker={handleRunBanker}
        onDetectDeadlock={handleDetectDeadlock}
        onRecover={handleRecover}
        onReset={handleReset}
        selectedProcess={selectedProcess}
        setSelectedProcess={setSelectedProcess}
      />
      
      <main className="flex-1 flex flex-col p-6 gap-6 overflow-hidden">
        <header className="flex justify-between items-center bg-white/80 backdrop-blur-md p-5 rounded-2xl shadow-sm border border-slate-200/60 relative overflow-hidden shrink-0">
          <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-indigo-100 to-violet-100 rounded-full blur-3xl opacity-50 pointer-events-none -translate-y-1/2 translate-x-1/3"></div>
          <div className="flex items-center gap-4 relative z-10">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/30 text-white">
              <Cpu size={24} />
            </div>
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-indigo-700 to-violet-600">
                Deadlock Simulator
              </h1>
              <p className="text-sm font-medium text-slate-500 mt-0.5">Visualize, Monitor, and Automatically Recover from OS Deadlocks</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
             {systemState === 'safe' && <span className="px-3 py-1 rounded-full bg-green-100 text-green-700 text-sm font-medium">Safe State</span>}
             {systemState === 'unsafe' && <span className="px-3 py-1 rounded-full bg-orange-100 text-orange-700 text-sm font-medium">Unsafe State</span>}
             {systemState === 'deadlock' && <motion.span animate={{ scale: [1, 1.05, 1] }} transition={{ repeat: Infinity }} className="px-3 py-1 rounded-full bg-red-100 text-red-700 text-sm font-medium">Deadlock Detected</motion.span>}
             {systemState === 'recovering' && <motion.span animate={{ opacity: [0.5, 1, 0.5] }} transition={{ repeat: Infinity }} className="px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-sm font-medium">Recovering...</motion.span>}
             {systemState === 'recovered' && <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-sm font-medium">System Recovered</span>}
          </div>
        </header>
        
        {safeSequence !== null && safeSequence.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 flex flex-col xl:flex-row items-center justify-between gap-4 shrink-0"
          >
            <div className="flex flex-col w-full xl:w-auto">
              <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider mb-2">Safe Sequence</h2>
              <div className="flex items-center flex-wrap gap-2">
                {safeSequence.map((pLabel, idx) => {
                  const pIndex = parseInt(pLabel.substring(1));
                  const isActive = activeProcessInSequence === pIndex;
                  return (
                    <React.Fragment key={pLabel}>
                      <div className={`px-3 py-1.5 rounded-lg font-bold text-sm transition-all duration-300 shadow-sm border
                        ${isActive ? 'bg-green-500 text-white border-green-600 scale-110 shadow-green-500/30 ring-2 ring-green-200' : 
                          activeProcessInSequence !== null && !isActive ? 'bg-slate-50 text-slate-400 border-slate-200 opacity-60' :
                          'bg-emerald-50 text-emerald-700 border-emerald-200'}`}
                      >
                        {pLabel}
                      </div>
                      {idx < safeSequence.length - 1 && (
                        <span className={`text-slate-300 font-bold transition-opacity ${isActive ? 'opacity-100' : 'opacity-60'}`}>→</span>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>

            {isSimulating && (
              <div className="flex items-center justify-between xl:justify-start gap-3 bg-slate-50 p-2 rounded-xl border border-slate-200 w-full xl:w-auto">
                <div className="flex gap-2">
                  <button 
                    onClick={togglePause}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold transition-colors shadow-sm w-24 flex items-center justify-center"
                  >
                    {isPaused ? 'Resume' : 'Pause'}
                  </button>
                  <button 
                    onClick={handleStopSimulation}
                    className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-sm font-semibold transition-colors shadow-sm"
                  >
                    Stop
                  </button>
                </div>
                <div className="flex items-center gap-1 border-l border-slate-300 pl-3">
                  <span className="text-xs font-bold text-slate-500 mr-1 hidden sm:inline">SPEED</span>
                  {[0.5, 1, 2].map(speed => (
                    <button
                      key={speed}
                      onClick={() => setPlaybackSpeed(speed)}
                      className={`px-2 py-1 rounded text-xs font-bold transition-colors ${playbackSpeed === speed ? 'bg-indigo-100 text-indigo-700 border border-indigo-200 shadow-sm' : 'text-slate-500 hover:bg-slate-200'}`}
                    >
                      {speed}x
                    </button>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}

        <div className="flex-1 flex gap-6 min-h-0">
          <div className="flex-[3] bg-white rounded-2xl shadow-sm border border-slate-200 p-2 overflow-hidden flex flex-col">
            <h2 className="px-4 pt-4 pb-2 text-lg font-semibold text-slate-700">Resource Allocation Graph</h2>
            <div className="flex-1 relative">
              <GraphPanel 
                numProcesses={numProcesses}
                numResources={numResources}
                allocation={allocation}
                request={request}
                available={available}
                deadlockedProcesses={deadlockedProcesses}
                terminatedProcesses={terminatedProcesses}
                selectedProcess={selectedProcess}
              />
            </div>
          </div>
          
          <div className="flex-1 bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
            <h2 className="p-4 text-lg font-semibold text-slate-700 border-b border-slate-100">Simulation Logs</h2>
            <LogPanel logs={logs} />
          </div>
        </div>

        <footer className="shrink-0 border-t border-slate-200 bg-white/50 rounded-xl p-3 px-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 font-medium shadow-sm backdrop-blur-sm mt-auto">
          <div className="flex items-center flex-wrap gap-2 justify-center sm:justify-start">
            <span className="font-bold text-slate-700">OS Deadlock Simulator</span>
            <span className="w-1 h-1 rounded-full bg-slate-300 hidden sm:block"></span>
            <span>Version 1.0</span>
            <span className="w-1 h-1 rounded-full bg-slate-300 hidden sm:block"></span>
            <span className="bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded border border-indigo-100">Academic Project</span>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400">Built with:</span>
              <span className="text-slate-600 font-semibold">React & Tailwind CSS</span>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}

export default App;
