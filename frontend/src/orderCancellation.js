// Mirror backend rules for display only; API checks ownership and locks the order.
export function cancellationBlock(order, guest = false) {
  if (!order) return "Không tìm thấy đơn hàng.";
  if (order.trang_thai_don === "DA_HUY") return "Đơn hàng đã hủy.";
  if (order.trang_thai_don === "HOAN_THANH") return "Đơn hàng đã hoàn thành.";
  if (
    !(guest ? ["CHO_XAC_NHAN"] : ["CHO_XAC_NHAN", "DA_XAC_NHAN"]).includes(
      order.trang_thai_don,
    )
  )
    return guest
      ? "Khách vãng lai chỉ có thể hủy khi đơn chờ xác nhận."
      : "Đơn đã được chuẩn bị hoặc giao hàng. Vui lòng liên hệ quán nếu cần hỗ trợ.";
  if (order.trang_thai_thanh_toan === "THANH_CONG")
    return "Đơn đã thanh toán. Vui lòng liên hệ quán để được hỗ trợ hoàn tiền.";
  if (
    order.phuong_thuc === "VNPAY" &&
    order.ma_giao_dich_vnpay &&
    order.trang_thai_thanh_toan === "CHUA_THANH_TOAN"
  )
    return "VNPay đang chờ xác nhận. Hãy đối soát giao dịch trước khi hủy.";
  return "";
}
