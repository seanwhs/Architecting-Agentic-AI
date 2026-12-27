import { Routes, Route, Link } from "react-router-dom";
import Layout from "./components/Layout";
import HomePage from "./pages/HomePage";
import ReaderPage from "./pages/ReaderPage";
import TutorialsPage from "./pages/TutorialsPage";
import LiveDemoPage from "./pages/LiveDemoPage";
import SimulatorPage from "./pages/SimulatorPage";
import QuizzesPage from "./pages/QuizzesPage";
import LibraryPage from "./pages/LibraryPage";
import DownloadsPage from "./pages/DownloadsPage";

function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-20 text-center" data-testid="not-found">
      <p className="text-6xl font-extrabold text-sky-400">404</p>
      <h1 className="mt-3 text-xl font-bold text-slate-200">This route escaped the loop.</h1>
      <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
        The SPA fallback served this page — routing handed back to React Router, as designed. Head home, or open the
        reader and search for what you were after.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <Link to="/" className="rounded-full bg-sky-500 px-4 py-2 text-sm font-semibold text-white">
          Home
        </Link>
        <Link to="/reader" className="rounded-full bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-200">
          Reader
        </Link>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/reader" element={<ReaderPage />} />
        <Route path="/tutorials" element={<TutorialsPage />} />
        <Route path="/live-demo" element={<LiveDemoPage />} />
        <Route path="/simulator" element={<SimulatorPage />} />
        <Route path="/quizzes" element={<QuizzesPage />} />
        <Route path="/library" element={<LibraryPage />} />
        <Route path="/downloads" element={<DownloadsPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
