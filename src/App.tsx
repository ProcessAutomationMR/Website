import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { ScrollToTop } from './components/ScrollToTop';
import { CookieConsent } from './components/CookieConsent';
import { SeoManager } from './components/SeoManager';
import { LocalBusinessJsonLd } from './components/LocalBusinessJsonLd';
import { Home } from './pages/Home';
import { CategoryPage } from './pages/CategoryPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ProductLegacyRedirect } from './pages/ProductLegacyRedirect';
import { LegacyRedirectPage } from './pages/LegacyRedirectPage';
import { LEGACY_REDIRECTS } from './seo/site';
import { ContactPage } from './pages/ContactPage';
import { AllProjectsPage } from './pages/AllProjectsPage';
import { MentionsLegalesPage } from './pages/MentionsLegalesPage';
import { PolitiqueConfidentialitePage } from './pages/PolitiqueConfidentialitePage';
import { SarlatPage } from './pages/SarlatPage';
import { BordeauxPage } from './pages/BordeauxPage';
import { ArcachonPage } from './pages/ArcachonPage';
import { CapFerretPage } from './pages/CapFerretPage';
import { BergeracPage } from './pages/BergeracPage';
import { NotFoundPage } from './pages/NotFoundPage';

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <LocalBusinessJsonLd />
      <SeoManager />
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-grow">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/projects" element={<AllProjectsPage />} />
            <Route path="/category/:category/:subcategory?" element={<CategoryPage />} />
            <Route path="/realisations/:slug" element={<ProductDetailPage />} />
            <Route path="/product/:projectId" element={<ProductLegacyRedirect />} />
            {LEGACY_REDIRECTS.map((redirect) => (
              <Route
                key={redirect.from}
                path={redirect.from}
                // React Router matches paths case-insensitively by default.
                // /category/Laquage must not capture the canonical /category/laquage page.
                caseSensitive={redirect.from !== redirect.from.toLowerCase()}
                element={<LegacyRedirectPage to={redirect.to} label={redirect.label} />}
              />
            ))}
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/menuisier-sarlat" element={<SarlatPage />} />
            <Route path="/menuisier-bordeaux" element={<BordeauxPage />} />
            <Route path="/menuisier-arcachon" element={<ArcachonPage />} />
            <Route path="/menuisier-cap-ferret" element={<CapFerretPage />} />
            <Route path="/menuisier-bergerac" element={<BergeracPage />} />
            <Route path="/mentions-legales" element={<MentionsLegalesPage />} />
            <Route path="/politique-confidentialite" element={<PolitiqueConfidentialitePage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
        <Footer />
      </div>
      <CookieConsent />
    </BrowserRouter>
  );
}

export default App;
