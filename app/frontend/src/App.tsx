import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from '@/components/ui/toaster';
import { JLPTProvider } from './context/JLPTContext';
import Layout from './components/Layout';
import Index from './pages/Index';
import Vocabulary from './pages/Vocabulary';
import Grammar from './pages/Grammar';
import PhotoRecognition from './pages/PhotoRecognition';
import BookReader from './pages/BookReader';
import MediaRecommendations from './pages/MediaRecommendations';
import AuthCallback from './pages/AuthCallback';

function App() {
  return (
    <JLPTProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route
            path="/*"
            element={
              <Layout>
                <Routes>
                  <Route path="/" element={<Index />} />
                  <Route path="/vocabulary" element={<Vocabulary />} />
                  <Route path="/grammar" element={<Grammar />} />
                  <Route path="/photo" element={<PhotoRecognition />} />
                  <Route path="/books" element={<BookReader />} />
                  <Route path="/media" element={<MediaRecommendations />} />
                </Routes>
              </Layout>
            }
          />
        </Routes>
        <Toaster />
      </BrowserRouter>
    </JLPTProvider>
  );
}

export default App;