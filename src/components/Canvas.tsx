import React, { useCallback } from 'react'
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  NodeTypes,
} from 'react-flow-renderer'
import { useStore } from '../store/store'
import { nodeTypes } from './NodeTypes'

// Import React Flow styles
import 'react-flow-renderer/dist/style.css'
import 'react-flow-renderer/dist/theme-default.css'

export const Canvas: React.FC = () => {
  const {
    nodes,
    edges,
    onNodesChange,
    onEdgesChange,
    onConnect,
    addNode,
  } = useStore()

  const handlePaneClick = () => {
    // No-op for now or handle global deselect if store supported it
    // selectNode(null) 
  }

  // Handle Drag over for dropping files/nodes (future expansion)
  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
  }, [])

  return (
    <div className="flex-1 h-full w-full bg-[var(--color-bg-950)] transition-colors duration-300">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        nodeTypes={nodeTypes as unknown as NodeTypes}
        onPaneClick={handlePaneClick}
        fitView
        className="bg-[var(--color-bg-950)]"
        defaultEdgeOptions={{
          type: 'smoothstep',
          animated: true,
          style: { stroke: 'var(--color-primary-500)', strokeWidth: 2 },
        }}
        minZoom={0.1}
        maxZoom={4}
      >
        <Background color="var(--color-border)" gap={20} size={1} />
        <Controls className="bg-[var(--color-surface)] text-[var(--color-text)] border-[var(--color-border)] fill-[var(--color-text)] [&>button]:fill-[var(--color-text)] [&>button:hover]:bg-[var(--color-surface-hover)]" />
        <MiniMap
          nodeColor={(n) => {
            if (n.type === 'custom') return 'var(--color-primary-500)';
            return '#eee';
          }}
          maskColor="var(--color-surface)"
          className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg overflow-hidden"
        />
      </ReactFlow>
    </div>
  )
}