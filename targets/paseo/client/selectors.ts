// Paseo's own element names, as shipped in the 0.17.6 desktop bundle. Shared by both
// themes so a rename is fixed in one place.

export const SIDEBAR = `div:has(> [data-testid="sidebar-footer"])`;
export const HEADER = `[data-testid="composer-dock-header"]`;
export const TAB = `[data-testid^="workspace-tab-"][role="button"]`;
export const SIDEBAR_FOCUSED = `#root:has([data-testid^="sidebar-"]:focus-within)`;
// Windows exist only in the wide layout; compact screens keep the chrome alone.
export const SIDEBARS = `[data-testid="wide-shell"] :is(${SIDEBAR}, [data-testid="settings-sidebar"])`;
// A main window is the workspace deck (chat plus explorer), or on other screens
// (settings, new workspace) the pane that holds the caption header.
export const DECK = `[data-testid^="workspace-deck-entry-"]`;
export const MAIN_WINDOW = `[data-testid="wide-shell"] :is(${DECK}, div:has(> ${HEADER}):not(${DECK} *))`;

export const TOOLBARS = `:is([data-testid="message-input-root"], [data-testid="sidebar-footer"], [data-testid="workspace-tabs-row"])`;
export const POPUPS = `:is([role="menu"], [data-fo-dialog-panel], [data-testid="workspace-hover-card"], div:has(> div > div > [role="menuitem"]), div:has(> div > [role="menuitem"]))`;
export const MENU_ITEM = `:is([role="menu"] [role="button"], [role="menuitem"])`;

export const ASSISTANT_MSG = `[data-testid="assistant-message"]`;
export const USER_MSG = `[data-testid="user-message"]`;
export const CODE_BLOCK = `${ASSISTANT_MSG} pre`;
export const INLINE_CODE = `${ASSISTANT_MSG} :not(pre) > code`;
export const BLOCKQUOTE = `${ASSISTANT_MSG} blockquote`;
export const TOOL_BADGE = `[data-testid="tool-call-badge"]`;
export const TOOL_GROUP = `[data-testid="tool-call-group"]`;
export const PLAN_CARD = `[data-testid="timeline-plan-card"]`;
export const WORKING_DOT = `[data-testid="turn-working-indicator"]`;
export const TOAST = `[data-testid="app-toast-message"]`;
