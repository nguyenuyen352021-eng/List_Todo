import React from 'react';
import { Text } from 'react-native';
import { Folder } from '../types/task';
import { PLANNED_ID } from '../services/planned';
import { OVERDUE_ID } from '../services/overdue';
import { Button, Sheet, styles } from './ui';

export function SystemFolderInfoModal({
  folder,
  onClose,
}: {
  folder: Folder;
  onClose: () => void;
}) {
  const description =
    folder.id === PLANNED_ID
      ? [
          'Lên kế hoạch công việc theo ngày thực hiện. Có thể xem hôm qua, hôm nay, ngày mai hoặc chọn ngày bất kỳ.',
          'Công việc chưa hoàn thành được tự động thêm vào My Day khi đến ngày thực hiện. Bản gốc vẫn được giữ trong Planned; mỗi công việc chỉ được tự động thêm một lần cho ngày đó.',
          'Ngày thực hiện dùng để lên kế hoạch; ngày đến hạn dùng để xác định quá hạn. Hai ngày này có thể khác nhau.',
        ]
      : folder.id === OVERDUE_ID
      ? [
          'Tập hợp công việc có ngày đến hạn trước hôm nay hoặc có ngày bỏ lỡ được ghi nhận.',
          'Công việc quá hạn được lưu thành bản sao độc lập. Sửa hoặc xoá ở đây không ảnh hưởng đến task gốc. Daily task tạo một bản sao cho mỗi ngày bỏ lỡ.',
          'Sửa, đánh dấu hoàn thành hoặc xóa công việc liên kết tại đây sẽ cập nhật công việc gốc. Công việc lặp hằng ngày xuất hiện khi có ngày bỏ lỡ.',
        ]
      : [
          'Tập trung công việc cần làm trong ngày. Có thể tạo trực tiếp hoặc thêm công việc từ thư mục khác.',
          'Khi sang ngày mới, công việc đã hoàn thành được dọn khỏi My Day, trừ công việc liên kết từ thư mục lặp hằng ngày. Công việc chưa hoàn thành được ghi nhận ngày bỏ lỡ và chuyển sang Task quá hạn.',
          'Công việc tạo trực tiếp được ưu tiên trước công việc nhập từ thư mục khác. Công việc nhập được sắp theo độ ưu tiên của thư mục nguồn.',
        ];
  return (
    <Sheet
      title={`Thông tin ${folder.name}`}
      onClose={onClose}
      footer={<Button label="Đã hiểu" onPress={onClose} />}
    >
      <Text accessibilityRole="header" style={styles.text}>
        Thuộc tính
      </Text>
      <Text style={styles.muted}>
        Thư mục hệ thống · {folder.name}
        {'\n'}
        Độ ưu tiên mặc định: {folder.priority}
        {'\n'}
        Có thể ẩn và hiện lại từ danh sách thư mục. Không thể xóa hoặc sửa cấu
        hình thư mục hệ thống. Ẩn thư mục vẫn giữ dữ liệu và các chức năng tự
        động.
      </Text>
      <Text accessibilityRole="header" style={styles.text}>
        Chức năng mặc định
      </Text>
      {description.map(paragraph => (
        <Text key={paragraph} style={styles.text}>
          {paragraph}
        </Text>
      ))}
    </Sheet>
  );
}
