import { AppProvider, useApp } from './context/AppContext';
import DotLanding from './components/DotLanding';
import Header from './components/Header';
import Breadcrumbs from './components/Breadcrumbs';
import Hero from './components/Hero';
import Workflow from './components/Workflow';
import Sidebar from './components/Sidebar';
import './App.css';

function AppContent() {
  const { lookupComplete } = useApp();

  if (!lookupComplete) {
    return <DotLanding />;
  }

  return (
    <div className="app">
      <Header />
      <Breadcrumbs />
      <Hero />
      <div className="app-main">
        <Workflow />
        <Sidebar />
      </div>
    </div>
  );
}

function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default App;
