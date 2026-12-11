import { Navigate, Route, Routes, useLocation } from "react-router";
import { inEvent, Rail } from "./components/Rail";
import { ThemeEffect } from "./components/ThemeEffect";
import { BossesPage } from "./pages/BossesPage";
import { PitchedPage } from "./pages/PitchedPage";
import { ChecklistPage } from "./pages/ChecklistPage";
import { ExpTablePage } from "./pages/ExpTablePage";
import { FamiliarsPage } from "./pages/FamiliarsPage";
import { HexaPage } from "./pages/HexaPage";
import { StatsPage } from "./pages/StatsPage";
import { SymbolsPage } from "./pages/SymbolsPage";
import { HomePage } from "./pages/HomePage";
import { FlamesPage } from "./pages/FlamesPage";
import { PotentialPage } from "./pages/PotentialPage";
import { UpgradesPage } from "./pages/UpgradesPage";
import { StarForcePage } from "./pages/StarForcePage";
import { GearPage } from "./pages/GearPage";
import { TbdPage } from "./pages/TbdPage";
import { ThemesPage } from "./pages/ThemesPage";
import { QuanahGearPage } from "./pages/QuanahGearPage";
import { QuanahHexaPage } from "./pages/QuanahHexaPage";
import { QuanahProgressPage } from "./pages/QuanahProgressPage";
import { QuanahRatesPage } from "./pages/QuanahRatesPage";
import { QuanahSettingsPage } from "./pages/QuanahSettingsPage";

export function App() {
  // v6.1.0: event mode's boxes are solid (the theme art behind made them hard to read; the owner: event pages only)
  const { pathname } = useLocation();
  return (
    <>
      <ThemeEffect />
      <div className={inEvent(pathname) ? "app event-mode" : "app"}>
        <Rail />
        <main className="page">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/bosses" element={<BossesPage />} />
            <Route path="/pitched" element={<PitchedPage />} />
            <Route path="/checklist" element={<ChecklistPage />} />
            <Route path="/symbols" element={<SymbolsPage />} />
            <Route path="/hexa" element={<HexaPage />} />
            <Route path="/familiars" element={<FamiliarsPage />} />
            <Route path="/stats" element={<StatsPage />} />
            <Route path="/gear" element={<GearPage />} />
            <Route path="/gear/flames" element={<FlamesPage />} />
            <Route path="/gear/starforce" element={<StarForcePage />} />
            <Route path="/gear/potential" element={<PotentialPage />} />
            <Route path="/gear/upgrades" element={<UpgradesPage />} />
            <Route path="/tbd/:n" element={<TbdPage />} />
            <Route path="/exp-table" element={<ExpTablePage />} />
            <Route path="/themes" element={<ThemesPage />} />
            <Route path="/event/quanah/progress" element={<QuanahProgressPage />} />
            <Route path="/event/quanah/gear" element={<QuanahGearPage />} />
            <Route path="/event/quanah/hexa" element={<QuanahHexaPage />} />
            <Route path="/event/quanah/rates" element={<QuanahRatesPage />} />
            <Route path="/event/quanah/settings" element={<QuanahSettingsPage />} />
            <Route path="/event/themes" element={<ThemesPage />} />
            <Route path="/event/*" element={<Navigate to="/event/quanah/progress" replace />} />
            <Route path="/event" element={<Navigate to="/event/quanah/progress" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </>
  );
}
