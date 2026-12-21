# Componentes de UI — vanilla → Next
Ligação entre o inventário (`UI COMPONENTS MASTER INVENTORY`) e o que existe no código. O inventário é uma lista-alvo; só se marcou o que se verificou no código.

| Inventário | No Next | Estado |
|---|---|---|
| BaseModal, BaseBottomSheet, ActionBottomSheet, NavigationDrawer (gaveta) | `components/ui/Camada.jsx` (`sheet`, `peek`, `drawer-*`, `dialog`) | novo (lote 11) |
| ConfirmationModal, DeleteConfirmationModal, AlertModal | `confirmar()` / `perguntar()` (`lib/camadas.js`) | novo |
| (prompt de valor) | `pedir()` | novo |
| Toast, SuccessToast, ErrorToast, WarningToast, InfoToast, UndoToast, ToastContainer, ToastCloseButton, ActionToast, ToastProgressBar | `lib/avisos.js` + `components/Avisos.jsx` | novo (visual do vanilla) |
| LoadingToast / UploadProgress | `avisarProgresso()` | novo |
| ScrollLock | `lib/scroll-lock.js` | novo |
| (BodyGuard — regra "body nunca partido") | `components/ui/BodyGuard.jsx` | novo |
| Select, ActionSheet de opções | `components/ui/SelectFolha.jsx` | novo |
| StepIndicator | `components/ui/Passos.jsx` (`Passos`) | novo, ainda sem uso |
| ProgressBar | `components/ui/Passos.jsx` (`Progresso`) | novo, ainda sem uso |
| Chip / filtros activos | `components/ui/FiltrosActivos.jsx` | novo, ainda sem uso |
| SearchSuggestions + recentes | `PesquisaSugestoes.jsx` + `lib/pesquisas-recentes.js` | ligado |
| PhoneInput / NumberInput (máscaras) | `lib/mascaras.js` | novo, ainda sem uso |
| Skeleton, SkeletonCard, SkeletonText | `components/Skeleton.jsx` | já existia |
| ErrorBoundary | `components/ErrorBoundary.jsx` | já existia |
| PWAInstallPrompt, OfflineBanner | `components/PwaStatus.jsx` | já existia |
| BottomNavigationBar, TopNavigationBar | `BottomNav.jsx`, `Topbar.jsx` | já existia |
| Rating, StoreCard, ProductCard | `Stars.jsx`, `StoreCard.jsx`, `ProductCard.jsx` | já existia |
