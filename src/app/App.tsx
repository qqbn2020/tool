import { HashRouter, Route, Routes } from 'react-router-dom'
import { ToastProvider } from '../shared/components/Toast'
import Shell from './Shell'
import HomePage from './HomePage'
import CategoryPage from './CategoryPage'
import ToolPage from './ToolPage'
import NotFoundPage from './NotFoundPage'

export default function App() {
  return (
    <ToastProvider>
      <HashRouter>
        <Routes>
          <Route element={<Shell />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/category/:slug" element={<CategoryPage />} />
            <Route path="/tool/:id" element={<ToolPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </HashRouter>
    </ToastProvider>
  )
}
