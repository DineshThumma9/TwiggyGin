import { AppShell } from '@/components/layout/AppShell'
import StyleLab from '@/style-lab/StyleLab'

function App() {
  const isStyleLab = window.location.pathname.startsWith('/style-lab')
  return isStyleLab ? <StyleLab /> : <AppShell />
}

export default App
