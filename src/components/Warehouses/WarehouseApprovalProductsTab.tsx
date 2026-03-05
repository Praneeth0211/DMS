import React from 'react';
import { CreateReturnNote } from './Return';

const WarehouseApprovalProductsTab: React.FC<{ approvalId: string; prId: string }> = ({ approvalId, prId }) => {
  return <CreateReturnNote approvalId={approvalId} prId={prId} />;
};

export default WarehouseApprovalProductsTab;