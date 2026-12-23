// Mỗi cặp ứng với một vị trí. Câu thứ hai dành cho lá chỉ trở ngại.
type Prompt = readonly [string, string];
type Guide = { intro: string; prompts: readonly [Prompt, Prompt, Prompt]; step: string; follow: string };

export const guides = {
  reunion: {
    intro: "Mình cùng nhìn lại điều khiến bạn muốn quay lại, chuyện từng ngăn cách hai người và điều cần thay đổi nếu bắt đầu lại.",
    prompts: [
      ["Điều gì ở người ấy từng khiến bạn cảm thấy được là chính mình?", "Bạn đang nhớ con người hiện tại của họ hay nhớ cảm giác có người bên cạnh?"],
      ["Hai bạn từng vượt qua bất đồng nào cùng nhau? Cách đó còn dùng được cho chuyện lần này không?", "Nếu vấn đề từng khiến hai người xa nhau lại xuất hiện, lần này mỗi người sẽ làm gì khác?"],
      ["Một cuộc trò chuyện có thể giúp hai người hiểu nhau hơn, kể cả khi chưa quyết định quay lại.", "Nếu vẫn phải bỏ qua những điều từng làm mình tổn thương, hãy cho bản thân thêm thời gian."],
    ],
    follow: "Trước khi liên lạc, thử hoàn thành câu “Mình chỉ muốn thử lại nếu cả hai cùng…”. Nếu họ đã yêu cầu giữ khoảng cách, hãy tôn trọng điều đó.",
    step: "Viết ra một điều bạn nhớ và một điều bạn không muốn lặp lại. Nếu cả hai đều muốn trò chuyện, thử hỏi “Theo bạn, điều gì đã thay đổi từ khi tụi mình chia tay?”",
  },
  quit: {
    intro: "Hai lá đầu đại diện cho hai lựa chọn song song. Lá cuối giúp bạn xác định điều cần cân nhắc trước khi quyết.",
    prompts: [
      ["Điều gì ở chỗ làm hiện tại vẫn đáng để bạn ở lại thêm sáu tháng?", "Nếu ở lại, vấn đề nào cần được giải quyết để bạn không tiếp tục thấy bế tắc?"],
      ["Ở nơi mới, cơ hội cụ thể nào khiến bạn muốn thử sức?", "Nếu rời đi, bạn đã tính đến khoảng trống thu nhập và thời gian tìm việc chưa?"],
      ["Chọn một tiêu chí quan trọng nhất với bạn rồi dùng cùng tiêu chí đó để so cả hai hướng.", "Nếu còn dựa vào lời hứa, hãy kiểm tra lại điều kiện thực tế trước khi nộp đơn nghỉ."],
    ],
    follow: "Nếu chưa có việc mới, thử lấy khoản tiết kiệm có thể dùng chia cho chi phí thiết yếu mỗi tháng. Bạn có đủ thời gian tìm chỗ phù hợp mà không phải nhận việc vì quá gấp không?",
    step: "Chia một trang giấy thành hai cột “Ở lại” và “Chuyển việc”. Ghi thu nhập thực nhận, số giờ làm và cơ hội học hỏi. Khoanh điều bạn còn chưa biết để hỏi cho rõ.",
  },
  feedback: {
    intro: "Mình cùng nhìn lại những tín hiệu ở nơi làm việc. Chỉ người được hỏi mới biết chắc họ đang nghĩ gì.",
    prompts: [
      ["Việc nào bạn làm gần đây đã nhận được phản hồi cụ thể?", "Bạn đang dựa vào nhận xét trực tiếp hay suy đoán từ thái độ của họ?"],
      ["Lần hai bên phối hợp ăn ý nhất, bạn đã làm tốt điều gì?", "Có kỳ vọng nào về chất lượng hoặc thời hạn mà hai bên chưa thống nhất không?"],
      ["Một ví dụ về kết quả vừa đạt được sẽ giúp bạn mở lời dễ hơn.", "Nếu chưa có phản hồi, đừng vội hiểu sự im lặng là lời chê."],
    ],
    follow: "Sau khi nhận góp ý, chọn một thay đổi có thể thử ngay trong tuần này và hẹn ngày xem lại kết quả.",
    step: "Chọn một việc vừa hoàn thành và hỏi “Theo anh chị, điểm nào em nên giữ và điểm nào em nên làm khác ở lần tới?”",
  },
  feelings: {
    intro: "Mình cùng nhìn vào những tín hiệu bạn có thể kiểm chứng trong cách hai người đối xử với nhau.",
    prompts: [
      ["Lần gần nhất họ chủ động dành thời gian cho bạn là khi nào?", "Điều gì khiến bạn băn khoăn nhất trong cách họ cư xử gần đây?"],
      ["Khi bạn chia sẻ điều quan trọng, họ có lắng nghe và hỏi lại không?", "Bạn có đang phải tự giải thích những lần lời nói và hành động của họ khác nhau không?"],
      ["Nếu thấy thoải mái, bạn có thể nói rõ mình mong điều gì và để họ có thời gian trả lời.", "Bạn có quyền chậm lại nếu chỉ mình bạn cố gắng giữ liên lạc."],
    ],
    follow: "Bạn có thể nói “Mình thích khoảng thời gian tụi mình ở bên nhau. Bạn có muốn gặp lại vào cuối tuần không?”. Nếu họ từ chối, hãy tôn trọng câu trả lời.",
    step: "Nhớ lại hai lần gần nhất hai người liên lạc. Ai chủ động, ai giữ lời hẹn? Nếu vẫn chưa rõ, thử hỏi “Bạn đang mong mối quan hệ của tụi mình sẽ đi đến đâu?”",
  },
  interview: {
    intro: "Mình cùng xem phần bạn đã chuẩn bị, điều dễ làm bạn mất tự tin và bước tiếp theo khi ứng tuyển.",
    prompts: [
      ["Kinh nghiệm nào của bạn khớp nhất với yêu cầu công việc?", "Phần nào trong mô tả công việc bạn chưa chắc mình đáp ứng được?"],
      ["Hãy chuẩn bị một ví dụ cho thấy cách bạn giải quyết vấn đề khi làm việc cùng người khác.", "Câu hỏi nào khiến bạn dễ mất bình tĩnh? Thử trả lời thành tiếng một lần."],
      ["Một ví dụ có kết quả đo được sẽ giúp người phỏng vấn hình dung rõ hơn năng lực của bạn.", "Trong lúc chờ phản hồi, hãy giữ thêm một lựa chọn ứng tuyển khác."],
    ],
    follow: "Thử ghi âm câu trả lời cho câu hỏi “Vì sao bạn phù hợp với vị trí này?”. Nghe lại và thay một lời tự nhận xét chung chung bằng một kết quả cụ thể.",
    step: "Chọn một dự án bạn từng tham gia. Tập kể trong một phút về khó khăn, việc bạn trực tiếp làm và kết quả đạt được.",
  },
} as const satisfies Record<string, Guide>;

export type GuideKey = keyof typeof guides;
