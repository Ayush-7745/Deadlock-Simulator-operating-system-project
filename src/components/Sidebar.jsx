import React, { useMemo, useState } from 'react';
import { Settings, Play, AlertTriangle, RefreshCw, Trash2, Database, Info } from 'lucide-react';
import clsx from 'clsx';

const MatrixTable = ({ title, tooltip, matrix, setMatrix, numProcesses, numResources, readOnly = false, hoveredRow, setHoveredRow, hoveredCol, setHoveredCol, selectedProcess, setSelectedProcess }) => {
  return (
    <div className="mb-6 bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden group">
      <div className="px-3 py-2 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <h3 className="text-sm font-semibold text-slate-700">{title}</h3>
          {tooltip && <div className="text-slate-400 hover:text-indigo-500 transition-colors cursor-help" title={tooltip}><Info size={14} /></div>}
        </div>
      </div>
      <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-slate-200">
        <table className="w-full text-sm text-left border-collapse">
          <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold">
            <tr>
              <th className="px-2 py-1.5 text-center border-b border-r border-slate-200 w-12 sticky left-0 bg-slate-50 z-10 shadow-[1px_0_0_0_#e2e8f0]"></th>
              {Array.from({ length: numResources }).map((_, j) => (
                <th 
                  key={`col-${j}`} 
                  className={clsx("px-2 py-1.5 text-center border-b border-slate-200 transition-colors cursor-default", hoveredCol === j ? "bg-indigo-100 text-indigo-800" : "")}
                  onMouseEnter={() => setHoveredCol(j)}
                  onMouseLeave={() => setHoveredCol(null)}
                >
                  R{j}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.map((row, i) => (
              <tr 
                key={`row-${i}`} 
                className={clsx(
                  "border-b border-slate-100 last:border-0 transition-colors",
                  hoveredRow === i ? "bg-indigo-50/50" : "even:bg-slate-50/30",
                  selectedProcess === i ? "bg-indigo-50 ring-1 ring-inset ring-indigo-300" : ""
                )}
              >
                <td 
                  className={clsx("px-2 py-1.5 text-center border-r border-slate-200 font-bold sticky left-0 cursor-pointer transition-colors z-10 shadow-[1px_0_0_0_#e2e8f0]", 
                    selectedProcess === i ? "bg-indigo-100 text-indigo-800" : hoveredRow === i ? "bg-indigo-50 text-indigo-700" : "bg-white text-slate-600"
                  )}
                  onClick={() => setSelectedProcess(selectedProcess === i ? null : i)}
                  onMouseEnter={() => setHoveredRow(i)}
                  onMouseLeave={() => setHoveredRow(null)}
                >
                  P{i}
                </td>
                {row.map((val, j) => (
                  <td 
                    key={`cell-${i}-${j}`} 
                    className={clsx("px-1 py-1 transition-colors", hoveredCol === j || hoveredRow === i ? "bg-indigo-50/30" : "")}
                    onMouseEnter={() => { setHoveredCol(j); setHoveredRow(i); }}
                    onMouseLeave={() => { setHoveredCol(null); setHoveredRow(null); }}
                  >
                    {readOnly ? (
                      <div className="w-full text-center py-1 font-medium text-slate-700">{val}</div>
                    ) : (
                      <input
                        type="number"
                        min="0"
                        value={val}
                        onChange={(e) => {
                          const newMatrix = [...matrix];
                          newMatrix[i] = [...newMatrix[i]];
                          newMatrix[i][j] = parseInt(e.target.value) || 0;
                          setMatrix(newMatrix);
                        }}
                        className="w-full bg-transparent border border-transparent rounded p-1 text-center hover:border-slate-300 focus:bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition-all font-medium text-slate-700"
                      />
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const Sidebar = ({
  numProcesses, numResources, setNumProcesses, setNumResources,
  allocation, setAllocation, max, setMax, request, setRequest, available, setAvailable,
  onGenerateSample, onRunBanker, onDetectDeadlock, onRecover, onReset,
  selectedProcess, setSelectedProcess
}) => {

  const [hoveredRow, setHoveredRow] = useState(null);
  const [hoveredCol, setHoveredCol] = useState(null);

  const needMatrix = useMemo(() => {
    return max.map((row, i) => 
      row.map((val, j) => Math.max(0, val - (allocation[i] ? allocation[i][j] : 0)))
    );
  }, [max, allocation]);

  const handleArrayChange = (array, setArray, i, value) => {
    const newArray = [...array];
    newArray[i] = parseInt(value) || 0;
    setArray(newArray);
  };

  const handleNumProcessesChange = (e) => {
    let newVal = parseInt(e.target.value) || 1;
    if (newVal > 10) newVal = 10;
    
    setNumProcesses(newVal);
    
    const resizeMatrix = (matrix) => {
      const newMatrix = [...matrix];
      if (newVal > newMatrix.length) {
        for (let i = newMatrix.length; i < newVal; i++) {
          newMatrix.push(Array(numResources).fill(0));
        }
      } else if (newVal < newMatrix.length) {
        newMatrix.length = newVal;
      }
      return newMatrix;
    };

    setAllocation(resizeMatrix(allocation));
    setMax(resizeMatrix(max));
    setRequest(resizeMatrix(request));
  };

  const handleNumResourcesChange = (e) => {
    let newVal = parseInt(e.target.value) || 1;
    if (newVal > 10) newVal = 10;
    
    setNumResources(newVal);
    
    const resizeMatrix = (matrix) => {
      return matrix.map(row => {
        const newRow = [...row];
        if (newVal > newRow.length) {
          for (let i = newRow.length; i < newVal; i++) {
            newRow.push(0);
          }
        } else if (newVal < newRow.length) {
          newRow.length = newVal;
        }
        return newRow;
      });
    };

    setAllocation(resizeMatrix(allocation));
    setMax(resizeMatrix(max));
    setRequest(resizeMatrix(request));
    
    const newAvailable = [...available];
    if (newVal > newAvailable.length) {
      for (let i = newAvailable.length; i < newVal; i++) {
        newAvailable.push(0);
      }
    } else if (newVal < newAvailable.length) {
      newAvailable.length = newVal;
    }
    setAvailable(newAvailable);
  };

  return (
    <aside className="w-[22rem] bg-white border-r border-slate-200 flex flex-col h-full shadow-sm z-10 relative">
      <div className="p-5 border-b border-slate-100 flex items-center gap-3 shrink-0">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-500 flex items-center justify-center shadow-lg shadow-indigo-500/20 text-white">
          <Settings size={20} />
        </div>
        <div>
          <h2 className="font-bold text-lg text-slate-800 leading-tight">Control Panel</h2>
          <p className="text-xs text-slate-500">System Parameters</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-5 scrollbar-thin scrollbar-thumb-slate-200 pb-32">
        
        <div className="flex gap-4 mb-6">
          <div className="flex-1">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">Processes</label>
            <input type="number" min="1" max="10" value={numProcesses} onChange={handleNumProcessesChange} className="w-full bg-white border border-slate-200 rounded-lg p-2 text-sm shadow-sm focus:ring-1 focus:ring-indigo-600 outline-none transition-all" />
          </div>
          <div className="flex-1">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">Resources</label>
            <input type="number" min="1" max="10" value={numResources} onChange={handleNumResourcesChange} className="w-full bg-white border border-slate-200 rounded-lg p-2 text-sm shadow-sm focus:ring-1 focus:ring-indigo-600 outline-none transition-all" />
          </div>
        </div>

        <div className="mb-6 bg-slate-50 p-4 rounded-xl border border-slate-100">
          <div className="flex items-center gap-1.5 mb-3">
            <h3 className="text-sm font-semibold text-slate-700">Available Resources</h3>
            <div className="text-slate-400 hover:text-indigo-500 transition-colors cursor-help" title="Currently unallocated resources in the system"><Info size={14} /></div>
          </div>
          <div className="flex flex-wrap gap-2">
            {available.map((val, i) => (
              <div 
                key={`avail-${i}`} 
                className={clsx("flex items-center gap-1.5 bg-white border rounded-lg p-1.5 px-3 shadow-sm transition-all focus-within:ring-2 focus-within:ring-indigo-500 focus-within:border-indigo-500", hoveredCol === i ? "border-indigo-400 ring-1 ring-indigo-400" : "border-slate-200")}
                onMouseEnter={() => setHoveredCol(i)}
                onMouseLeave={() => setHoveredCol(null)}
              >
                <span className="text-xs font-bold text-slate-500">R{i} =</span>
                <input
                  type="number"
                  min="0"
                  value={val}
                  onChange={(e) => handleArrayChange(available, setAvailable, i, e.target.value)}
                  className="w-10 text-center text-sm outline-none font-semibold text-slate-700 bg-transparent"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6 mt-4">
          <MatrixTable 
            title="Allocation Matrix" 
            tooltip="Resources currently allocated to each process" 
            matrix={allocation} 
            setMatrix={setAllocation} 
            numProcesses={numProcesses} 
            numResources={numResources}
            hoveredRow={hoveredRow} setHoveredRow={setHoveredRow}
            hoveredCol={hoveredCol} setHoveredCol={setHoveredCol}
            selectedProcess={selectedProcess} setSelectedProcess={setSelectedProcess}
          />
          <MatrixTable 
            title="Max Matrix" 
            tooltip="Maximum resources each process may need" 
            matrix={max} 
            setMatrix={setMax} 
            numProcesses={numProcesses} 
            numResources={numResources}
            hoveredRow={hoveredRow} setHoveredRow={setHoveredRow}
            hoveredCol={hoveredCol} setHoveredCol={setHoveredCol}
            selectedProcess={selectedProcess} setSelectedProcess={setSelectedProcess}
          />
          <MatrixTable 
            title="Request Matrix" 
            tooltip="Resources currently requested by processes" 
            matrix={request} 
            setMatrix={setRequest} 
            numProcesses={numProcesses} 
            numResources={numResources}
            hoveredRow={hoveredRow} setHoveredRow={setHoveredRow}
            hoveredCol={hoveredCol} setHoveredCol={setHoveredCol}
            selectedProcess={selectedProcess} setSelectedProcess={setSelectedProcess}
          />
          <MatrixTable 
            title="Need Matrix" 
            tooltip="Remaining resources needed for completion" 
            matrix={needMatrix} 
            readOnly={true}
            numProcesses={numProcesses} 
            numResources={numResources}
            hoveredRow={hoveredRow} setHoveredRow={setHoveredRow}
            hoveredCol={hoveredCol} setHoveredCol={setHoveredCol}
            selectedProcess={selectedProcess} setSelectedProcess={setSelectedProcess}
          />
        </div>
        
      </div>

      <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-slate-100 bg-slate-50/95 backdrop-blur-sm space-y-2 z-20 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
        <button onClick={onGenerateSample} className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-lg text-sm font-medium bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors shadow-sm">
          <Database size={16} /> Sample Data
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button onClick={onRunBanker} className="flex items-center justify-center gap-1 py-2 px-3 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors shadow-sm shadow-indigo-600/20">
            <Play size={14} /> Banker's
          </button>
          <button onClick={onDetectDeadlock} className="flex items-center justify-center gap-1 py-2 px-3 rounded-lg text-xs font-semibold bg-orange-500 text-white hover:bg-orange-600 transition-colors shadow-sm shadow-orange-500/20">
            <AlertTriangle size={14} /> Detect
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button onClick={onRecover} className="flex items-center justify-center gap-1 py-2 px-3 rounded-lg text-xs font-semibold bg-emerald-500 text-white hover:bg-emerald-600 transition-colors shadow-sm shadow-emerald-500/20">
            <RefreshCw size={14} /> Recover
          </button>
          <button onClick={onReset} className="flex items-center justify-center gap-1 py-2 px-3 rounded-lg text-xs font-semibold bg-slate-200 text-slate-700 hover:bg-slate-300 transition-colors">
            <Trash2 size={14} /> Reset
          </button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
