import React from "react";
import RowActionsMenu from "@/components/common/RowActionsMenu";
import { MENU_ACTIONS } from "@/utils/constants";

const ContextMenu = ({
  menuState,
  onClose,
  onAction,
  customActions = null,
}) => (
  <RowActionsMenu
    open={menuState.open}
    top={menuState.top}
    left={menuState.left}
    items={customActions || MENU_ACTIONS}
    onAction={onAction}
    onClose={onClose}
    row={menuState.row}
  />
);

export default ContextMenu;
