import React from 'react';
import { Text } from 'react-native';
import { Folder } from '../types/task';
import { Button, Sheet, styles } from './ui';

export function FolderDescriptionModal({
  folder,
  onClose,
}: {
  folder: Folder;
  onClose: () => void;
}) {
  return (
    <Sheet
      title={`Thông tin ${folder.name}`}
      onClose={onClose}
      footer={<Button label="Đóng" onPress={onClose} />}
    >
      <Text style={styles.text}>{folder.description}</Text>
    </Sheet>
  );
}
