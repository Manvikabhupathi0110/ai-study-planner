import { generateJSON, isAnyAIConfigured } from './ai/aiProviderManager.js';

const VALID_LAYOUTS = ['tree', 'flowchart', 'concept', 'table', 'timeline', 'network'];

const generateFallbackMindMap = ({ title, topicContext, subjectName = '', layoutType = 'tree' }) => {
  const rootLabel = title || 'Concept Map';

  const defaultNodeDetails = [
    {
      nodeId: 'root',
      summary: `Core overview of ${rootLabel}`,
      details: `This central concept establishes the structural invariants and foundational axioms within ${subjectName || 'the curriculum'}.`,
      keyTakeaways: ['Foundational definition', 'Primary input constraints', 'Expected system properties'],
    },
    {
      nodeId: 'b1',
      summary: 'Theoretical foundations & formal axioms',
      details: 'Examines formal specifications, mathematical bounds, and invariant maintenance.',
      keyTakeaways: ['Axiomatic basis', 'Formal guarantees', 'Boundary limits'],
    },
    {
      nodeId: 'b2',
      summary: 'Architecture, protocols & design patterns',
      details: 'Covers internal data representations, interface boundaries, and communication pipelines.',
      keyTakeaways: ['Layered abstractions', 'State machine transitions', 'Subsystem decoupling'],
    },
    {
      nodeId: 'b3',
      summary: 'Execution flow, algorithms & lifecycle',
      details: 'Analyzes runtime operations, computational complexity, and optimization heuristics.',
      keyTakeaways: ['Runtime Big-O bounds', 'Synchronization primitives', 'Failure recovery'],
    },
    {
      nodeId: 'b4',
      summary: 'Practical implementations & examination problems',
      details: 'Focuses on synthesis problems, real-world case studies, and common pitfalls.',
      keyTakeaways: ['High-yield exam questions', 'Real-world benchmarks', 'Anti-patterns'],
    },
  ];

  // 1. Tree layout fallback
  if (layoutType === 'tree') {
    const nodes = [
      { id: 'root', label: rootLabel, level: 0, color: '#6366F1', parentId: null },
      { id: 'b1', label: '1. Theoretical Foundations', level: 1, color: '#3B82F6', parentId: 'root' },
      { id: 'b1_1', label: 'Core Axioms & Laws', level: 2, color: '#60A5FA', parentId: 'b1' },
      { id: 'b1_2', label: 'Definitions & Notation', level: 2, color: '#60A5FA', parentId: 'b1' },
      { id: 'b2', label: '2. Architecture & Design', level: 1, color: '#10B981', parentId: 'root' },
      { id: 'b2_1', label: 'Structural Components', level: 2, color: '#34D399', parentId: 'b2' },
      { id: 'b2_2', label: 'Data Flow & Protocols', level: 2, color: '#34D399', parentId: 'b2' },
      { id: 'b3', label: '3. Algorithms & Execution', level: 1, color: '#F59E0B', parentId: 'root' },
      { id: 'b3_1', label: 'State Transitions', level: 2, color: '#FBBF24', parentId: 'b3' },
      { id: 'b3_2', label: 'Complexity Bounds', level: 2, color: '#FBBF24', parentId: 'b3' },
      { id: 'b4', label: '4. Real-World Applications', level: 1, color: '#EC4899', parentId: 'root' },
      { id: 'b4_1', label: 'Industrial Implementations', level: 2, color: '#F472B6', parentId: 'b4' },
      { id: 'b4_2', label: 'Best Practices & Security', level: 2, color: '#F472B6', parentId: 'b4' },
    ];
    const edges = [
      { from: 'root', to: 'b1', label: '' },
      { from: 'b1', to: 'b1_1', label: '' },
      { from: 'b1', to: 'b1_2', label: '' },
      { from: 'root', to: 'b2', label: '' },
      { from: 'b2', to: 'b2_1', label: '' },
      { from: 'b2', to: 'b2_2', label: '' },
      { from: 'root', to: 'b3', label: '' },
      { from: 'b3', to: 'b3_1', label: '' },
      { from: 'b3', to: 'b3_2', label: '' },
      { from: 'root', to: 'b4', label: '' },
      { from: 'b4', to: 'b4_1', label: '' },
      { from: 'b4', to: 'b4_2', label: '' },
    ];
    return { title: rootLabel, layoutType: 'tree', nodes, edges, nodeDetails: defaultNodeDetails, layoutData: null };
  }

  // 2. Flowchart fallback
  if (layoutType === 'flowchart') {
    const nodes = [
      { id: 'step_start', label: `Start: Initialize ${rootLabel}`, level: 0, color: '#10B981', parentId: null },
      { id: 'step_input', label: 'Validate Parameters & Preconditions', level: 1, color: '#06B6D4', parentId: 'step_start' },
      { id: 'step_decision', label: 'Check Boundary Criteria Met?', level: 1, color: '#F59E0B', parentId: 'step_input' },
      { id: 'step_process_a', label: 'Execute Transformation Pipeline', level: 2, color: '#6366F1', parentId: 'step_decision' },
      { id: 'step_process_b', label: 'Fallback / Alternative Routing', level: 2, color: '#EC4899', parentId: 'step_decision' },
      { id: 'step_verify', label: 'Verify Invariant Consistency', level: 3, color: '#8B5CF6', parentId: 'step_process_a' },
      { id: 'step_end', label: `End: Output Verified ${rootLabel} State`, level: 4, color: '#10B981', parentId: 'step_verify' },
    ];
    const edges = [
      { from: 'step_start', to: 'step_input', label: 'Sequential' },
      { from: 'step_input', to: 'step_decision', label: 'Ready' },
      { from: 'step_decision', to: 'step_process_a', label: 'Yes / True' },
      { from: 'step_decision', to: 'step_process_b', label: 'No / False' },
      { from: 'step_process_a', to: 'step_verify', label: 'Next' },
      { from: 'step_process_b', to: 'step_verify', label: 'Merge' },
      { from: 'step_verify', to: 'step_end', label: 'Validated' },
    ];
    return { title: rootLabel, layoutType: 'flowchart', nodes, edges, nodeDetails: defaultNodeDetails, layoutData: null };
  }

  // 3. Concept Map fallback
  if (layoutType === 'concept') {
    const nodes = [
      { id: 'root', label: rootLabel, level: 0, color: '#6366F1', parentId: null },
      { id: 'c1', label: 'System Constraints', level: 1, color: '#3B82F6', parentId: 'root' },
      { id: 'c2', label: 'Control Mechanism', level: 1, color: '#10B981', parentId: 'root' },
      { id: 'c3', label: 'Execution Engine', level: 1, color: '#F59E0B', parentId: 'root' },
      { id: 'c4', label: 'Output Artifacts', level: 1, color: '#EC4899', parentId: 'root' },
    ];
    const edges = [
      { from: 'root', to: 'c1', label: 'governed by' },
      { from: 'root', to: 'c2', label: 'orchestrated through' },
      { from: 'c2', to: 'c3', label: 'triggers' },
      { from: 'c3', to: 'c4', label: 'yields' },
      { from: 'c4', to: 'c1', label: 'complies with' },
    ];
    return { title: rootLabel, layoutType: 'concept', nodes, edges, nodeDetails: defaultNodeDetails, layoutData: null };
  }

  // 4. Table visualization fallback
  if (layoutType === 'table') {
    const tableData = {
      headers: ['Dimension / Approach', 'Key Mechanism', 'Time Complexity', 'Space Complexity', 'Ideal Use Case'],
      rows: [
        ['Foundational Approach', 'Standard sequential baseline', 'O(n)', 'O(1)', 'Small inputs & validation'],
        ['Optimized Variant', 'Divide & conquer / logarithmic index', 'O(log n)', 'O(log n)', 'High-concurrency systems'],
        ['Dynamic Memory Strategy', 'Memoized state cache', 'O(n)', 'O(n)', 'Overlapping subproblems'],
        ['Heuristic Approximation', 'Greedy local optima', 'O(n log n)', 'O(1)', 'NP-hard constraint satisfaction'],
      ],
    };
    return {
      title: `${rootLabel} - Comparison Matrix`,
      layoutType: 'table',
      nodes: [
        { id: 'tbl_root', label: rootLabel, level: 0, color: '#6366F1', parentId: null },
      ],
      edges: [],
      nodeDetails: defaultNodeDetails,
      layoutData: tableData,
    };
  }

  // 5. Timeline fallback
  if (layoutType === 'timeline') {
    const timelineData = {
      milestones: [
        { phase: 'Phase 1: Inception', title: 'Theoretical Invariant Formulation', description: 'Initial mathematical definitions and core problem articulation.', status: 'Foundational' },
        { phase: 'Phase 2: Protocol Design', title: 'Interface & Architecture Specification', description: 'Design of message formats, state transitions, and error handling.', status: 'Design' },
        { phase: 'Phase 3: Implementation', title: 'Algorithmic Optimization & Concurrency', description: 'Scaling algorithms for multi-threaded and distributed environments.', status: 'Execution' },
        { phase: 'Phase 4: Modern Standards', title: 'Industrial Adoption & Hardening', description: 'Production deployment, safety verification, and formal proofs.', status: 'Production' },
      ],
    };
    return {
      title: `${rootLabel} - Chronological Evolution`,
      layoutType: 'timeline',
      nodes: [
        { id: 'tl_root', label: rootLabel, level: 0, color: '#6366F1', parentId: null },
      ],
      edges: [],
      nodeDetails: defaultNodeDetails,
      layoutData: timelineData,
    };
  }

  // 6. Network fallback
  const nodes = [
    { id: 'n_hub', label: rootLabel, level: 0, color: '#6366F1', parentId: null },
    { id: 'n1', label: 'Data Invariants', level: 1, color: '#3B82F6', parentId: 'n_hub' },
    { id: 'n2', label: 'Concurrency Engine', level: 1, color: '#10B981', parentId: 'n_hub' },
    { id: 'n3', label: 'Memory Hierarchy', level: 1, color: '#F59E0B', parentId: 'n_hub' },
    { id: 'n4', label: 'Security & Fault Tolerance', level: 1, color: '#EC4899', parentId: 'n_hub' },
    { id: 'n5', label: 'Runtime Telemetry', level: 1, color: '#8B5CF6', parentId: 'n_hub' },
  ];
  const edges = [
    { from: 'n_hub', to: 'n1', label: 'regulates' },
    { from: 'n_hub', to: 'n2', label: 'coordinates' },
    { from: 'n_hub', to: 'n3', label: 'allocates' },
    { from: 'n_hub', to: 'n4', label: 'safeguards' },
    { from: 'n2', to: 'n3', label: 'accesses' },
    { from: 'n1', to: 'n4', label: 'verifies' },
    { from: 'n3', to: 'n5', label: 'monitors' },
  ];
  return { title: rootLabel, layoutType: 'network', nodes, edges, nodeDetails: defaultNodeDetails, layoutData: null };
};

export const generateMindMapData = async ({
  title,
  topicContext,
  subjectName = '',
  requestedLayout = null,
  userId = null,
}) => {
  const chosenLayout = VALID_LAYOUTS.includes(requestedLayout) ? requestedLayout : null;

  if (!isAnyAIConfigured()) {
    return generateFallbackMindMap({ title, topicContext, subjectName, layoutType: chosenLayout || 'tree' });
  }

  const prompt = `You are an elite educational concept visualizer and cognitive architect.
Analyze the following curriculum topic and create a rich, structured visual representation.

Subject: ${subjectName || 'Academic Course'}
Topic: ${title}
Context:
"""
${(topicContext || title).slice(0, 4000)}
"""

VISUALIZATION FORMAT REQUIREMENTS:
We support 6 distinct visualization formats:
1. "tree": Classic hierarchical concept breakdown (root -> branches -> sub-branches)
2. "flowchart": Sequential step-by-step process / pipeline / decision tree (algorithms, workflows, cycles)
3. "concept": Interconnected concept map with explicit semantic relationship labels on edges (e.g. "causes", "inherits", "regulates")
4. "table": Structured comparison / matrix (comparing algorithms, methods, taxonomies)
5. "timeline": Chronological milestones or sequential evolutionary phases
6. "network": Interconnected cluster graph showing multidirectional dependencies

${chosenLayout ? `MANDATORY INSTRUCTION: You MUST format the output specifically using the requested layout: "${chosenLayout}".` : 'Analyze the topic and automatically select the SINGLE BEST layout among ["tree", "flowchart", "concept", "table", "timeline", "network"]. For example, an algorithm is best as "flowchart", comparison is best as "table", history/evolution is best as "timeline", and multi-part systems are "tree" or "concept".'}

OUTPUT SCHEMA (Strict JSON):
{
  "title": "${title}",
  "layoutType": "tree" | "flowchart" | "concept" | "table" | "timeline" | "network",
  "layoutData": {
    // If layoutType is "table":
    // "headers": ["Criteria", "Method A", "Method B", ...],
    // "rows": [["Feature 1", "Val A", "Val B"], ...]
    // If layoutType is "timeline":
    // "milestones": [{"phase": "Phase 1", "title": "...", "description": "...", "status": "..."}]
    // For other layouts, layoutData can be null
  },
  "nodes": [
    {
      "id": "unique_string_id",
      "label": "Concise Label (2-6 words)",
      "level": 0,
      "color": "#4F46E5",
      "parentId": null
    }
  ],
  "edges": [
    {
      "from": "valid_node_id",
      "to": "valid_node_id",
      "label": "Semantic relationship or action (e.g., 'yields', 'requires', 'True')"
    }
  ],
  "nodeDetails": [
    {
      "nodeId": "unique_string_id",
      "summary": "1-sentence conceptual summary",
      "details": "Detailed 2-3 sentence academic explanation for this specific node",
      "keyTakeaways": ["Exam point 1", "Key formula or rule", "Common pitfall"]
    }
  ]
}

Rules:
1. For nodes & edges, ensure every edge 'from' and 'to' matches an existing node id.
2. Provide at least 5-10 nodes for tree/flowchart/concept/network.
3. Keep node labels concise for visual rendering.
4. Output strict JSON only. No markdown fences.`;

  try {
    const result = await generateJSON({
      messages: [
        {
          role: 'system',
          content: 'You are an educational visual modeler. Always return strictly valid JSON matching the schema.',
        },
        { role: 'user', content: prompt },
      ],
      temperature: 0.35,
      feature: 'mind_map',
      userId,
    });

    const parsed = result.data;
    const finalLayout = VALID_LAYOUTS.includes(parsed.layoutType)
      ? parsed.layoutType
      : chosenLayout || 'tree';

    const nodes = Array.isArray(parsed.nodes) ? parsed.nodes : [];
    const edges = Array.isArray(parsed.edges) ? parsed.edges : [];
    const nodeDetails = Array.isArray(parsed.nodeDetails) ? parsed.nodeDetails : [];

    const nodeIds = new Set(nodes.map((n) => n.id));
    const validEdges = edges.filter((e) => nodeIds.has(e.from) && nodeIds.has(e.to));

    return {
      title: parsed.title || title,
      layoutType: finalLayout,
      layoutData: parsed.layoutData || null,
      nodes: nodes.length > 0 ? nodes : [{ id: 'root', label: title, level: 0, color: '#6366F1', parentId: null }],
      edges: validEdges,
      nodeDetails,
      provider: result.provider,
      modelUsed: result.modelUsed,
      fallbackUsed: result.fallbackUsed,
    };
  } catch (error) {
    console.warn('[MindMapService] AI generation failed, utilizing academic fallback:', error.message);
    return generateFallbackMindMap({
      title,
      topicContext,
      subjectName,
      layoutType: chosenLayout || 'tree',
    });
  }
};
