import React, { useState } from 'react';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Layers,
  ArrowRight,
  GitBranch,
  Table,
  Clock,
  Share2,
  Download,
  Info,
  X,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';

export const MindMapViewer = ({ mindMap, onSwitchLayout, switching = false }) => {
  const [zoom, setZoom] = useState(1);
  const [collapsedNodes, setCollapsedNodes] = useState(new Set());
  const [selectedNodeDetails, setSelectedNodeDetails] = useState(null);

  if (!mindMap) {
    return (
      <div className="p-8 text-center text-slate-400 bg-slate-900 rounded-3xl border border-slate-800">
        No mind map data available.
      </div>
    );
  }

  const currentLayout = mindMap.layoutType || 'tree';
  const nodes = mindMap.nodes || [];
  const edges = mindMap.edges || [];
  const nodeDetails = mindMap.nodeDetails || [];
  const layoutData = mindMap.layoutData;

  const rootNode = nodes.find((n) => n.parentId === null || n.level === 0) || nodes[0] || { id: 'root', label: mindMap.title };
  const level1Nodes = nodes.filter((n) => n.parentId === rootNode.id || n.level === 1);

  const getChildren = (parentId) => {
    return nodes.filter((n) => n.parentId === parentId);
  };

  const toggleCollapse = (id) => {
    setCollapsedNodes((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleNodeClick = (node) => {
    const detail = nodeDetails.find((d) => d.nodeId === node.id) || {
      nodeId: node.id,
      summary: node.label,
      details: `In-depth academic concept breakdown for "${node.label}" in ${mindMap.title}.`,
      keyTakeaways: ['Core definition & invariants', 'Key algorithm or principle', 'Potential exam question trap'],
    };
    setSelectedNodeDetails({ ...detail, label: node.label, color: node.color });
  };

  const handleExportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(mindMap, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `${mindMap.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_mindmap.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="relative w-full overflow-hidden bg-slate-950 rounded-3xl border border-slate-800 shadow-2xl min-h-[580px] flex flex-col text-slate-200">
      {/* Top Floating Bar */}
      <div className="p-4 sm:p-5 border-b border-slate-800/80 bg-slate-900/90 backdrop-blur-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 z-20">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-600/30 text-indigo-400 border border-indigo-500/30 flex items-center justify-center">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-[10px] font-mono uppercase tracking-widest text-indigo-400 font-bold">
                Adaptive Layout:
              </span>
              <span className="px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 text-xs font-semibold uppercase">
                {currentLayout}
              </span>
            </div>
            <h3 className="text-base font-bold text-white tracking-tight mt-0.5">{mindMap.title}</h3>
          </div>
        </div>

        {/* Toolbar & Layout Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Layout switcher dropdown */}
          <div className="flex items-center space-x-1.5 bg-slate-800/80 p-1 rounded-xl border border-slate-700/60">
            <label className="text-[11px] text-slate-400 pl-2 font-medium">Format:</label>
            <select
              value={currentLayout}
              onChange={(e) => onSwitchLayout && onSwitchLayout(e.target.value)}
              disabled={switching}
              className="bg-slate-900 text-xs font-semibold text-white px-2.5 py-1.5 rounded-lg border border-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="tree">🌳 Tree Hierarchy</option>
              <option value="flowchart">🔀 Flowchart Process</option>
              <option value="concept">🔗 Concept Map</option>
              <option value="table">📊 Comparison Table</option>
              <option value="timeline">⏳ Timeline Milestones</option>
              <option value="network">🕸️ Network Graph</option>
            </select>
          </div>

          {/* Zoom controls */}
          <div className="flex items-center space-x-1 bg-slate-800/80 p-1 rounded-xl border border-slate-700/60">
            <button
              onClick={() => setZoom((z) => Math.min(z + 0.15, 1.8))}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-700/60 rounded-lg transition"
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              onClick={() => setZoom((z) => Math.max(z - 0.15, 0.5))}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-700/60 rounded-lg transition"
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              onClick={() => setZoom(1)}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-700/60 rounded-lg transition"
              title="Reset Zoom"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            onClick={handleExportJSON}
            className="p-2 text-slate-400 hover:text-white bg-slate-800/80 hover:bg-slate-700 rounded-xl border border-slate-700/60 transition"
            title="Export Mind Map Data (JSON)"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Canvas Area */}
      <div className="flex-1 overflow-auto p-8 relative flex items-center justify-center min-h-[460px]">
        {switching && (
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center z-30">
            <div className="flex items-center space-x-3 text-indigo-400 text-sm font-semibold animate-pulse">
              <Sparkles className="w-5 h-5" />
              <span>Adapting visual layout to {currentLayout}...</span>
            </div>
          </div>
        )}

        <div
          style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
          className="transition-transform duration-200 w-full max-w-6xl flex flex-col items-center"
        >
          {/* FORMAT 1: TREE HIERARCHY */}
          {currentLayout === 'tree' && (
            <div className="flex flex-col items-center space-y-10 w-full">
              {/* Root Node */}
              <div
                onClick={() => handleNodeClick(rootNode)}
                className="cursor-pointer group relative"
              >
                <div className="px-8 py-4 rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-800 text-white font-extrabold text-lg shadow-xl shadow-indigo-600/30 border border-indigo-400/30 tracking-tight text-center max-w-md ring-4 ring-indigo-500/10 hover:ring-indigo-500/30 transition transform hover:-translate-y-0.5">
                  {rootNode.label}
                  <span className="block text-[11px] font-mono text-indigo-200 font-normal mt-0.5">
                    Click for core concept summary
                  </span>
                </div>
              </div>

              {/* Branches */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
                {level1Nodes.map((l1, idx) => {
                  const children = getChildren(l1.id);
                  const isCollapsed = collapsedNodes.has(l1.id);
                  const branchColors = [
                    'from-sky-500 to-blue-600 border-sky-400/40 text-sky-100',
                    'from-emerald-500 to-teal-600 border-emerald-400/40 text-emerald-100',
                    'from-purple-500 to-violet-600 border-purple-400/40 text-purple-100',
                    'from-amber-500 to-orange-600 border-amber-400/40 text-amber-100',
                    'from-rose-500 to-pink-600 border-rose-400/40 text-rose-100',
                  ];
                  const colorClass = branchColors[idx % branchColors.length];

                  return (
                    <div
                      key={l1.id}
                      className="flex flex-col space-y-3 bg-slate-900/60 p-4 rounded-2xl border border-slate-800/80 backdrop-blur-sm shadow-lg"
                    >
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleNodeClick(l1)}
                          className={`flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r ${colorClass} text-white font-bold text-xs sm:text-sm shadow-md border text-left truncate transition hover:brightness-110`}
                        >
                          {l1.label}
                        </button>
                        {children.length > 0 && (
                          <button
                            onClick={() => toggleCollapse(l1.id)}
                            className="p-2 text-slate-400 hover:text-white bg-slate-800 rounded-xl border border-slate-700 text-xs font-mono"
                            title={isCollapsed ? 'Expand branch' : 'Collapse branch'}
                          >
                            {isCollapsed ? `+${children.length}` : '−'}
                          </button>
                        )}
                      </div>

                      {!isCollapsed && children.length > 0 && (
                        <div className="space-y-2 pl-2 border-l border-slate-800">
                          {children.map((l2) => (
                            <div
                              key={l2.id}
                              onClick={() => handleNodeClick(l2)}
                              className="px-3.5 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-800 border border-slate-700/70 text-xs font-medium text-slate-200 shadow-xs flex items-center justify-between cursor-pointer transition hover:border-slate-500"
                            >
                              <span className="truncate">{l2.label}</span>
                              <Info className="w-3.5 h-3.5 text-slate-500 hover:text-indigo-400 flex-shrink-0 ml-2" />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* FORMAT 2: FLOWCHART PROCESS */}
          {currentLayout === 'flowchart' && (
            <div className="flex flex-col items-center space-y-6 w-full max-w-2xl">
              {nodes.map((node, idx) => {
                const incomingEdge = edges.find((e) => e.to === node.id);
                return (
                  <React.Fragment key={node.id}>
                    {idx > 0 && (
                      <div className="flex flex-col items-center space-y-1">
                        {incomingEdge?.label && (
                          <span className="px-2.5 py-0.5 rounded-full bg-slate-800 text-[10px] font-mono text-indigo-300 border border-slate-700">
                            {incomingEdge.label}
                          </span>
                        )}
                        <ArrowRight className="w-4 h-4 text-indigo-400 rotate-90" />
                      </div>
                    )}
                    <div
                      onClick={() => handleNodeClick(node)}
                      className={`w-full max-w-lg p-4 rounded-2xl cursor-pointer border shadow-lg transition transform hover:-translate-y-0.5 ${
                        idx === 0
                          ? 'bg-gradient-to-r from-emerald-600 to-teal-700 border-emerald-400/40 text-white font-bold text-sm text-center'
                          : idx === nodes.length - 1
                          ? 'bg-gradient-to-r from-indigo-600 to-indigo-800 border-indigo-400/40 text-white font-bold text-sm text-center'
                          : 'bg-slate-900 border-slate-700 text-slate-100 hover:border-indigo-500'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <span className="w-6 h-6 rounded-lg bg-black/20 text-white text-xs font-mono font-bold flex items-center justify-center">
                            {idx + 1}
                          </span>
                          <span className="text-sm font-semibold">{node.label}</span>
                        </div>
                        <Info className="w-4 h-4 opacity-50 hover:opacity-100" />
                      </div>
                    </div>
                  </React.Fragment>
                );
              })}
            </div>
          )}

          {/* FORMAT 3: CONCEPT MAP */}
          {currentLayout === 'concept' && (
            <div className="w-full space-y-6">
              <div className="text-center mb-6">
                <span className="px-6 py-3 rounded-2xl bg-indigo-600 text-white font-extrabold text-base shadow-lg border border-indigo-400/30 inline-block">
                  {rootNode.label}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {nodes.filter((n) => n.id !== rootNode.id).map((node) => {
                  const edge = edges.find((e) => e.to === node.id || e.from === node.id);
                  return (
                    <div
                      key={node.id}
                      onClick={() => handleNodeClick(node)}
                      className="p-4 rounded-2xl bg-slate-900 border border-slate-800 hover:border-indigo-500 shadow-md cursor-pointer transition flex flex-col justify-between space-y-3"
                    >
                      <div>
                        {edge?.label && (
                          <span className="text-[10px] font-mono uppercase text-indigo-400 font-bold block mb-1">
                            Relation: {edge.label}
                          </span>
                        )}
                        <h4 className="text-sm font-bold text-white">{node.label}</h4>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-800 pt-2">
                        <span>Click to inspect</span>
                        <Info className="w-3.5 h-3.5 text-indigo-400" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* FORMAT 4: TABLE COMPARISON */}
          {currentLayout === 'table' && (
            <div className="w-full bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-xl">
              {layoutData?.headers && layoutData?.rows ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-slate-800/80 border-b border-slate-700 text-indigo-300 font-bold font-mono">
                        {layoutData.headers.map((h, i) => (
                          <th key={i} className="p-3.5">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {layoutData.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-slate-800/40 transition">
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className={`p-3.5 ${cIdx === 0 ? 'font-bold text-white' : 'text-slate-300'}`}>
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-8 text-center text-slate-400">
                  <Table className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  <p className="text-sm">Structured comparison matrix generated for this topic.</p>
                </div>
              )}
            </div>
          )}

          {/* FORMAT 5: TIMELINE */}
          {currentLayout === 'timeline' && (
            <div className="w-full max-w-3xl space-y-4">
              {(layoutData?.milestones || []).map((ms, idx) => (
                <div
                  key={idx}
                  className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-indigo-500 shadow-md transition flex items-start space-x-4"
                >
                  <div className="w-8 h-8 rounded-xl bg-indigo-600/30 text-indigo-400 border border-indigo-500/30 flex items-center justify-center font-bold text-xs flex-shrink-0">
                    {idx + 1}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono uppercase text-indigo-400 font-bold">{ms.phase || `Stage ${idx + 1}`}</span>
                      {ms.status && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                          {ms.status}
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm font-bold text-white mt-1">{ms.title}</h4>
                    <p className="text-xs text-slate-400 mt-1">{ms.description}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* FORMAT 6: NETWORK GRAPH */}
          {currentLayout === 'network' && (
            <div className="w-full space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {nodes.map((node) => {
                  const connectedEdges = edges.filter((e) => e.from === node.id || e.to === node.id);
                  return (
                    <div
                      key={node.id}
                      onClick={() => handleNodeClick(node)}
                      className="p-4 rounded-2xl bg-slate-900 border border-slate-800 hover:border-indigo-400/80 shadow-md cursor-pointer transition flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-pulse" />
                          <span className="text-[10px] font-mono text-slate-500">
                            {connectedEdges.length} connections
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-white">{node.label}</h4>
                      </div>
                      <div className="mt-3 pt-2 border-t border-slate-800/80 text-[10px] text-slate-400 flex items-center justify-between">
                        <span>Click details</span>
                        <Info className="w-3.5 h-3.5 text-indigo-400" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Node Details Modal */}
      {selectedNodeDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-lg bg-slate-900 rounded-3xl border border-slate-700 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md">
                  <Info className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-white">{selectedNodeDetails.label}</h3>
              </div>
              <button
                onClick={() => setSelectedNodeDetails(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs sm:text-sm text-slate-300">
              <div>
                <span className="text-[11px] uppercase tracking-wider font-mono text-indigo-400 font-bold block mb-1">
                  Core Summary
                </span>
                <p className="bg-slate-800/80 p-3 rounded-xl border border-slate-700/80 leading-relaxed">
                  {selectedNodeDetails.summary || selectedNodeDetails.label}
                </p>
              </div>

              {selectedNodeDetails.details && (
                <div>
                  <span className="text-[11px] uppercase tracking-wider font-mono text-slate-400 font-bold block mb-1">
                    Academic Explanation
                  </span>
                  <p className="bg-slate-800/50 p-3 rounded-xl border border-slate-800 leading-relaxed text-slate-300">
                    {selectedNodeDetails.details}
                  </p>
                </div>
              )}

              {selectedNodeDetails.keyTakeaways && selectedNodeDetails.keyTakeaways.length > 0 && (
                <div>
                  <span className="text-[11px] uppercase tracking-wider font-mono text-emerald-400 font-bold block mb-1">
                    Key Exam Takeaways
                  </span>
                  <ul className="space-y-1.5 bg-slate-800/50 p-3 rounded-xl border border-slate-800">
                    {selectedNodeDetails.keyTakeaways.map((point, i) => (
                      <li key={i} className="flex items-start space-x-2 text-slate-300">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 mt-0.5 flex-shrink-0" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setSelectedNodeDetails(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MindMapViewer;
