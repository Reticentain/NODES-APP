import React, { useEffect } from 'react'
import { TopBar } from './components/TopBar'
import { Canvas } from './components/Canvas'
import { Home } from './components/Home'
import { useStore } from './store/store'

const App: React.FC = () => {
  const { currentView, theme } = useStore()

  return (
    <div className={`flex flex-col h-screen ${theme.mode} theme-${theme.color} bg-[var(--color-bg-950)] text-[var(--color-text)] transition-colors duration-300`}>
      {currentView === 'home' ? (
        <Home />
      ) : (
        <>
          <TopBar />
          <Canvas />
        </>
      )}
    </div>
  )
}

export default App