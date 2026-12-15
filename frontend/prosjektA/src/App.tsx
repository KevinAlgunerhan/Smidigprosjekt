
import ProjectA from "./pages/ProjectA";

import {
  HousingWishesProvider,
} from "./context/HousingWishesContext";

function App() {
  return (
    <HousingWishesProvider>

      <ProjectA canChoose={true} />

    </HousingWishesProvider>
  );
}

export default App;
