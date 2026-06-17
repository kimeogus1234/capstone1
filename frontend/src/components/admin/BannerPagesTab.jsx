import React, { useState } from 'react';
import BannerPageListPage from './BannerPageListPage';
import BannerPageCreateEditPage from './BannerPageCreateEditPage';

export default function BannerPagesTab() {
  const [mode, setMode] = useState('list'); // list | create | edit
  const [editId, setEditId] = useState(null);

  const openCreate = () => {
    setMode('create');
  };

  const openEdit = (id) => {
    setEditId(id);
    setMode('edit');
  };

  const backToList = () => {
    setMode('list');
    setEditId(null);
  };

  return (
    <div>
      {mode === 'list' && (
        <BannerPageListPage
          onCreate={openCreate}
          onEdit={openEdit}
        />
      )}

      {mode === 'create' && (
        <BannerPageCreateEditPage
          mode="create"
          onBack={backToList}
        />
      )}

      {mode === 'edit' && (
        <BannerPageCreateEditPage
          mode="edit"
          id={editId}
          onBack={backToList}
        />
      )}
    </div>
  );
}
