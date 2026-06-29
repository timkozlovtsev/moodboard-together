import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import { PeerProvider } from './context/PeerContext.tsx'
import { YjsProvider } from './context/YjsContext.tsx'
import { BrowserRouter } from 'react-router-dom'
import './index.css';

createRoot(document.getElementById('root')!).render(
    <BrowserRouter>
        <PeerProvider>
            <YjsProvider>
                <App />
            </YjsProvider>
        </PeerProvider>
    </BrowserRouter>
)
