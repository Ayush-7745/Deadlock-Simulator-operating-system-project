import React, { useEffect, useState, useMemo } from 'react';
import { ReactFlow, Controls, Background, useNodesState, useEdgesState, MarkerType, Handle, Position } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { motion } from 'framer-motion';

const PROCESS_COLORS = [
  '#dc2626', // Dark Red
  '#38bdf8', // Light Blue
  '#4c1d95', // Dark Purple
  '#fbbf24', // Light Yellow/Amber
  '#0f172a', // Very Dark Slate/Black
  '#f472b6', // Light Pink
  '#c2410c', // Dark Orange
  '#2dd4bf', // Light Teal
];

const GraphLegend = ({ numProcesses }) => (
  <div className="bg-slate-50 border-t border-slate-200 p-3 text-[11px] font-medium text-slate-600 flex gap-x-6 items-center shrink-0 rounded-b-xl overflow-x-auto whitespace-nowrap scrollbar-thin scrollbar-thumb-slate-300">
    <div className="flex items-center gap-4">
      <div className="flex items-center gap-2 group cursor-help" title="Process is executing normally">
        <span className="w-2.5 h-2.5 rounded-full bg-green-500 shadow-sm"></span>
        <span>Running</span>
      </div>
      <div className="flex items-center gap-2 group cursor-help" title="Process is waiting for resources">
        <span className="w-2.5 h-2.5 rounded-full bg-orange-500 shadow-sm"></span>
        <span>Waiting</span>
      </div>
      <div className="flex items-center gap-2 group cursor-help" title="Process is caught in a deadlock">
        <span className="w-2.5 h-2.5 rounded-full bg-red-500 shadow-sm animate-pulse"></span>
        <span className="text-red-700">Deadlocked</span>
      </div>
    </div>

    <div className="w-px h-5 bg-slate-300 hidden md:block"></div>

    <div className="flex items-center gap-4">
      {Array.from({ length: numProcesses }).map((_, i) => {
        const color = PROCESS_COLORS[i % PROCESS_COLORS.length];
        return (
          <div key={`legend-p${i}`} className="flex items-center gap-2 group cursor-help" title={`Dashed line: P${i} requests`}>
            <div className="w-5 h-0 border-b-[1.5px] border-dashed relative flex items-center justify-end" style={{ borderColor: color }}>
               <div className="w-0 h-0 border-y-[2px] border-y-transparent border-l-[3px] translate-x-[1px]" style={{ borderLeftColor: color }}></div>
            </div>
            <span>P{i} Requests</span>
          </div>
        );
      })}
      <div className="flex items-center gap-2 group cursor-help" title="Solid green line: Resource is currently allocated to this process">
        <div className="w-5 h-0.5 bg-green-500 relative flex items-center justify-end">
           <div className="w-0 h-0 border-y-[2px] border-y-transparent border-l-[3px] border-l-green-500 translate-x-[1px]"></div>
        </div>
        <span>Allocated</span>
      </div>
    </div>

    <div className="w-px h-5 bg-slate-300 hidden lg:block"></div>

    <div className="flex items-center gap-4">
      <div className="flex items-center gap-2 group cursor-help" title="Process Node">
        <div className="w-4 h-4 rounded-full border border-indigo-300 bg-indigo-50 flex items-center justify-center text-[7px] font-bold text-indigo-700">P</div>
        <span>Process Node</span>
      </div>
      <div className="flex items-center gap-2 group cursor-help" title="Resource Node with total available instances badge">
        <div className="w-4 h-4 rounded-sm border border-emerald-300 bg-emerald-50 flex items-center justify-center text-[7px] font-bold text-emerald-700 relative">
          R
          <div className="absolute -top-1 -right-1 w-2 h-2 bg-emerald-500 text-white flex items-center justify-center text-[5px] rounded-full border border-white font-bold">#</div>
        </div>
        <span>Resource Node</span>
      </div>
    </div>

    <div className="w-px h-5 bg-slate-300 hidden xl:block"></div>

    <div className="flex items-center gap-3">
      <div className="flex items-center gap-1.5 cursor-help" title="System is in a safe state, no deadlock possible">
        <span className="px-1.5 py-0.5 rounded bg-green-100 text-green-700 text-[8px] font-bold uppercase tracking-wider border border-green-200">Safe</span>
      </div>
      <div className="flex items-center gap-1.5 cursor-help" title="System is unsafe and deadlock might occur or has occurred">
        <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-700 text-[8px] font-bold uppercase tracking-wider border border-red-200">Unsafe</span>
      </div>
    </div>
  </div>
);

const ProcessNode = ({ data, selected }) => (
  <motion.div 
    initial={false}
    animate={{ opacity: data.isTerminated ? 0.3 : 1, scale: data.isTerminated ? 0.9 : 1 }}
    transition={{ duration: 0.5 }}
    className={`w-16 h-16 rounded-full flex flex-col items-center justify-center font-bold shadow-md transition-colors border-2 relative
    ${data.isDeadlocked 
      ? 'bg-red-50 shadow-red-500/40 shadow-lg animate-pulse text-red-600 border-red-500' 
      : data.isTerminated 
        ? 'bg-slate-100 text-slate-400 border-slate-300'
        : 'bg-white hover:shadow-md'
    } ${selected && !data.isTerminated ? 'ring-4 ring-indigo-200/50' : ''}`}
    style={(!data.isTerminated && !data.isDeadlocked) ? { borderColor: data.color, color: data.color } : {}}
  >
    <Handle type="target" position={Position.Left} id="target" style={{ opacity: 0 }} />
    <span className="text-lg">{data.label}</span>
    
    <div className={`absolute -bottom-3 px-2 py-0.5 rounded-full text-[9px] uppercase tracking-wider font-bold border shadow-sm whitespace-nowrap z-10
      ${data.status === 'Deadlocked' ? 'bg-red-500 text-white border-red-600' :
        data.status === 'Terminated' ? 'bg-slate-500 text-white border-slate-600' :
        data.status === 'Waiting' ? 'bg-orange-500 text-white border-orange-600' :
        'bg-green-500 text-white border-green-600'}`}
    >
      {data.status}
    </div>

    <Handle type="source" position={Position.Right} id="source" style={{ opacity: 0 }} />
  </motion.div>
);

const ResourceNode = ({ data, selected }) => (
  <div className={`w-20 h-20 rounded-2xl flex flex-col items-center justify-center font-bold shadow-md transition-all border-2 relative
    ${selected ? 'ring-4 ring-emerald-200/50' : ''}
    bg-emerald-50 text-emerald-700 border-emerald-300 hover:shadow-emerald-300/50 hover:border-emerald-400`}
  >
    <Handle type="target" position={Position.Left} id="target" style={{ opacity: 0 }} />
    <span className="text-lg mb-1">{data.label}</span>
    <div className="absolute -top-3 -right-3 w-7 h-7 rounded-full bg-emerald-500 text-white text-xs flex items-center justify-center font-bold shadow-sm border-2 border-white">
      {data.instances}
    </div>
    <Handle type="source" position={Position.Right} id="source" style={{ opacity: 0 }} />
  </div>
);

const nodeTypes = {
  process: ProcessNode,
  resource: ResourceNode,
};

const GraphPanel = ({ numProcesses, numResources, allocation, request, available, deadlockedProcesses, terminatedProcesses = [], selectedProcess }) => {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  useEffect(() => {
    const newNodes = [];
    const newEdges = [];

    // Layout configuration
    const processX = 150;
    const resourceX = 550;
    const startY = 100;
    const ySpacing = 120;

    // Add Process Nodes
    for (let i = 0; i < numProcesses; i++) {
      const isDeadlocked = deadlockedProcesses.includes(i);
      const isTerminated = terminatedProcesses.includes(i);
      
      let isWaiting = false;
      if (!isDeadlocked && !isTerminated) {
        for (let j = 0; j < numResources; j++) {
           if (request[i] && request[i][j] > 0) { isWaiting = true; break; }
        }
      }
      
      let status = 'Running';
      if (isTerminated) status = 'Terminated';
      else if (isDeadlocked) status = 'Deadlocked';
      else if (isWaiting) status = 'Waiting';

      newNodes.push({
        id: `P${i}`,
        type: 'process',
        position: { x: processX, y: startY + (i * ySpacing) },
        data: { 
          label: `P${i}`,
          isDeadlocked,
          isTerminated,
          status,
          color: PROCESS_COLORS[i % PROCESS_COLORS.length]
        },
        selected: selectedProcess === i,
      });
    }

    // Add Resource Nodes
    for (let j = 0; j < numResources; j++) {
      newNodes.push({
        id: `R${j}`,
        type: 'resource',
        position: { x: resourceX, y: startY + (j * ySpacing) },
        data: { 
          label: `R${j}`,
          instances: available[j] || 0
        },
      });
    }

    // Add Edges
    for (let i = 0; i < numProcesses; i++) {
      for (let j = 0; j < numResources; j++) {
        
        // Allocation: Resource -> Process
        if (allocation[i] && allocation[i][j] > 0) {
          newEdges.push({
            id: `e-R${j}-P${i}`,
            source: `R${j}`,
            target: `P${i}`,
            sourceHandle: 'target',
            targetHandle: 'source',
            label: `R${j} → P${i} (${allocation[i][j]})`,
            animated: true,
            style: { stroke: '#22c55e', strokeWidth: 3 },
            markerEnd: { type: MarkerType.ArrowClosed, color: '#22c55e', width: 20, height: 20 },
            className: 'allocation-edge',
            labelStyle: { fill: '#166534', fontWeight: 600, fontSize: 12 },
            labelBgStyle: { fill: '#ffffff', fillOpacity: 1, rx: 8, stroke: '#22c55e', strokeWidth: 1.5 },
            labelBgPadding: [8, 6]
          });
        }

        // Request: Process -> Resource
        if (request[i] && request[i][j] > 0) {
          const isDeadlockedEdge = deadlockedProcesses.includes(i);
          const processColor = PROCESS_COLORS[i % PROCESS_COLORS.length];
          const color = processColor;
          const labelText = `P${i} → R${j} (${request[i][j]})`;
          const labelColor = processColor;

          newEdges.push({
            id: `e-P${i}-R${j}`,
            source: `P${i}`,
            target: `R${j}`,
            sourceHandle: 'source',
            targetHandle: 'target',
            label: labelText,
            animated: true,
            style: { 
              stroke: color, 
              strokeWidth: 2,
              strokeDasharray: '6, 4',
            },
            markerEnd: { type: MarkerType.ArrowClosed, color: color, width: 20, height: 20 },
            className: isDeadlockedEdge ? 'deadlock-edge request-edge' : 'request-edge',
            labelStyle: { fill: labelColor, fontWeight: 600, fontSize: 12 },
            labelBgStyle: { fill: '#ffffff', fillOpacity: 1, rx: 8, stroke: labelColor, strokeWidth: 1.5 },
            labelBgPadding: [8, 6]
          });
        }
      }
    }

    setNodes(newNodes);
    setEdges(newEdges);
  }, [numProcesses, numResources, allocation, request, available, deadlockedProcesses, terminatedProcesses, selectedProcess]);

  return (
    <div className="w-full h-full flex flex-col bg-slate-50/50 rounded-xl relative overflow-hidden border border-slate-200">
      <div className="flex-1 relative overflow-hidden min-h-0">
        {deadlockedProcesses.length > 0 && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 0.15, 0] }}
              transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
              className="absolute inset-0 bg-red-500 pointer-events-none z-10"
            />
            <motion.div 
              initial={{ y: -50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="absolute top-4 left-1/2 -translate-x-1/2 bg-red-600 text-white px-6 py-2 rounded-full font-bold shadow-lg shadow-red-500/50 z-20 flex items-center gap-2"
            >
              <span className="w-2 h-2 rounded-full bg-white animate-pulse"></span>
              DEADLOCK DETECTED
            </motion.div>
          </>
        )}
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.3 }}
          attributionPosition="bottom-right"
          defaultEdgeOptions={{
            type: 'smoothstep',
          }}
          className="graph-panel-flow"
        >
          <Background color="#cbd5e1" gap={20} size={1.5} />
          <Controls className="bg-white border border-slate-200 shadow-md rounded-lg [&>button]:border-slate-200" />
        </ReactFlow>
      </div>
      <GraphLegend numProcesses={numProcesses} />
    </div>
  );
};

export default GraphPanel;
