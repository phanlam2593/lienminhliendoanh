// Mỗi cặp ứng với một vị trí. Câu thứ hai dành cho lá chỉ trở ngại.
type Prompt = readonly [string, string];
type Guide = { intro: string; prompts: readonly [Prompt, Prompt, Prompt]; step: string; follow: string };

type PracticalGuide = Guide & {
  labels: readonly [string, string, string];
  ready: string;
  caution: string;
  limit: string;
};

export const practical = {
  raise: {
    labels: ["Đóng góp của bạn", "Điều cần chứng minh", "Cách đề xuất"],
    intro: "Mình cùng xem bạn có gì để đưa vào cuộc trao đổi về lương và cần chuẩn bị thêm điều gì.",
    prompts: [
      ["Kết quả nào cho thấy bạn đã làm nhiều hơn phạm vi ban đầu?", "Có phần việc quan trọng nào quản lý chưa nhìn thấy không?"],
      ["Bạn có thể đo tác động bằng thời gian, chi phí hoặc doanh thu không?", "Nếu ngân sách đang hạn chế, bạn có thể đề nghị xét lại vào thời điểm nào?"],
      ["Thử mở đầu bằng trách nhiệm mới rồi nêu mức lương mong muốn.", "Hãy hỏi tiêu chí xét tăng lương trước khi đưa ra một con số."],
    ],
    ready: "bạn có thể đề nghị một buổi trao đổi về lương",
    caution: "hãy chuẩn bị bằng chứng về đóng góp trước khi đề xuất tăng lương",
    limit: "Mức điều chỉnh còn tùy đánh giá của quản lý và ngân sách.",
    step: "Chọn hai kết quả gần nhất, ghi rõ phần bạn làm và thay đổi đo được sau đó.",
    follow: "Thử hỏi quản lý “Mình có thể dành 20 phút để trao đổi về trách nhiệm mới và mức lương tương ứng không?”",
  },
  exam: {
    labels: ["Nền tảng hiện tại", "Phần dễ mất điểm", "Cách ôn tập"],
    intro: "Mình cùng nhìn vào phần đã nắm chắc, lỗi dễ lặp lại và việc nên ưu tiên khi ôn thi.",
    prompts: [
      ["Dạng bài nào bạn đã tự giải được mà không cần xem đáp án?", "Bạn đang thiếu kiến thức nền hay chỉ mất bình tĩnh khi làm đề?"],
      ["Ở lần làm đề gần nhất, bạn còn dư thời gian ở phần nào?", "Bạn thường mất điểm vì đọc sót đề, quên kiến thức hay thiếu thời gian?"],
      ["Hãy thử làm lại một đề cũ để đo tiến bộ.", "Chia phần khó nhất thành từng dạng nhỏ trước khi luyện cả đề."],
    ],
    ready: "bạn có thể chuyển sang luyện đề có bấm giờ",
    caution: "nên ưu tiên ôn lại dạng bài hay sai trước khi tăng số đề",
    limit: "Kết quả thi cần đối chiếu với điểm chính thức.",
    step: "Lấy bài làm gần nhất, đánh dấu ba câu sai và ghi lý do bên cạnh từng câu.",
    follow: "Ngày mai hãy che lời giải, làm lại các câu đã sai và so thời gian với lần trước.",
  },
  debt: {
    labels: ["Nguồn tiền trả nợ", "Khoản dễ quá hạn", "Kế hoạch thanh toán"],
    intro: "Mình cùng xem khoản nào đến hạn trước và số tiền thực sự còn lại sau chi phí thiết yếu.",
    prompts: [
      ["Sau các chi phí bắt buộc, mỗi tháng bạn còn dư bao nhiêu?", "Khoản thu nào bạn đang trông chờ nhưng chưa chắc nhận đúng hạn?"],
      ["Có khoản nào cho phép trả trước mà không mất phí không?", "Khoản nào sắp đến hạn hoặc có phí trả chậm cao?"],
      ["Bạn có thể đặt lịch thanh toán ngay sau ngày nhận lương không?", "Nếu thiếu tiền kỳ tới, hãy liên hệ bên cho vay sớm để hỏi phương án phù hợp."],
    ],
    ready: "hãy kiểm tra xem phần tiền dư có đủ trả nợ theo lịch không",
    caution: "hãy tính phần thiếu hụt trước kỳ trả nợ gần nhất",
    limit: "Thời gian trả hết nợ phụ thuộc vào dư nợ, lãi suất và số tiền trả mỗi kỳ.",
    step: "Lập bảng từng khoản nợ, ngày đến hạn, tiền tối thiểu và phí trễ hạn.",
    follow: "Trừ sinh hoạt phí và các khoản tối thiểu khỏi thu nhập chắc chắn. Nếu còn dư, so lãi suất và phí trả trước để chọn khoản trả thêm.",
  },
  capital: {
    labels: ["Nguồn vốn", "Rủi ro mất vốn", "Điều cần kiểm chứng"],
    intro: "Mình cùng xem nguồn vốn, mức thiệt hại có thể chịu được và những thông tin còn thiếu.",
    prompts: [
      ["Khoản vốn này có tách biệt với tiền sinh hoạt không?", "Nếu cần tiền gấp, bạn có phải bán khi đang lỗ không?"],
      ["Bạn đã tính cả phí và thời gian rút vốn chưa?", "Nếu mất vốn, bạn có còn đủ tiền cho các khoản đến hạn không?"],
      ["Hãy đối chiếu thông tin với tài liệu độc lập.", "Khoan chuyển tiền khi chưa rõ điều kiện rút vốn và bên chịu trách nhiệm."],
    ],
    ready: "hãy kiểm chứng chi phí và khả năng rút vốn trước khi quyết định",
    caution: "hãy làm rõ rủi ro mất vốn trước khi cam kết",
    limit: "Tarot không dự báo lợi nhuận hay xác định khoản đầu tư an toàn.",
    step: "Thử tính tình huống không có lợi nhuận trong một năm và xem khoản chi nào sẽ bị ảnh hưởng.",
    follow: "Ghi riêng số vốn có thể mất, phí giao dịch và thời hạn thu hồi. Kiểm tra các con số với nguồn độc lập.",
  },
  confess: {
    labels: ["Điều bạn muốn nói", "Sự thoải mái của cả hai", "Cách bày tỏ"],
    intro: "Mình cùng xem bạn mong gì khi tỏ tình và cách để người ấy có thể đáp lại một cách thoải mái.",
    prompts: [
      ["Bạn muốn chia sẻ cảm xúc hay muốn bắt đầu một mối quan hệ?", "Nếu chưa nhận được câu trả lời ngay, bạn có sẵn lòng chờ không?"],
      ["Hai người có cùng chủ động dành thời gian cho nhau không?", "Người ấy có từng nói rằng họ cần giữ khoảng cách không?"],
      ["Hãy chọn lúc cả hai thoải mái và có thể nói riêng.", "Tránh đặt họ vào tình huống phải trả lời trước mặt người khác."],
    ],
    ready: "có thể cân nhắc bày tỏ nếu cả hai đều thoải mái",
    caution: "chưa nên vội tỏ tình khi bạn còn trông đợi một câu trả lời nhất định",
    limit: "Chỉ người ấy mới có thể cho bạn biết họ có cùng cảm xúc hay không.",
    step: "Thử viết điều bạn muốn nói trong một câu ngắn, bỏ phần yêu cầu họ trả lời ngay.",
    follow: "Nếu họ từ chối hoặc đã yêu cầu giữ khoảng cách, hãy tôn trọng lựa chọn đó và dừng lại.",
  },
} as const satisfies Record<string, PracticalGuide>;

export type PracticalKey = keyof typeof practical;

export const guides = {
  ...practical,
  contact: {
    intro: "Mình cùng xem điều khiến bạn muốn liên lạc, điều cần cân nhắc và cách mở lời.",
    prompts: [
      ["Bạn muốn hỏi thăm hay có chuyện cụ thể cần nói với họ?", "Nếu họ không trả lời, bạn có thấy ổn với việc mình đã mở lời không?"],
      ["Lần trò chuyện gần nhất, cả hai có thoải mái tiếp tục câu chuyện không?", "Hãy nhìn lại lần liên lạc gần nhất. Có dấu hiệu nào cho thấy họ cần thêm khoảng cách không?"],
      ["Nếu có dịp nói chuyện, bạn muốn bắt đầu bằng câu nào để họ dễ tự quyết định có đáp lại hay không?", "Điều gì sẽ giúp bạn bớt sốt ruột trước khi quyết định gửi tin?"],
    ],
    step: "Nếu cả hai vẫn thoải mái liên lạc, hãy nhắn một câu ngắn như “Dạo này bạn thế nào?”. Nếu họ im lặng, đừng nhắn dồn.",
    follow: "Chỉ gửi khi bạn chấp nhận được cả khả năng họ không trả lời. Sau đó, hãy để họ tự quyết định có tiếp tục trò chuyện hay không.",
  },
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

// Các vị trí chung dùng cùng cách diễn giải. Hai trải có thứ tự khác nhau.
const positionPrompts = {
  present: ["Điều gì đang giúp bạn tiến gần hơn tới mục tiêu?", "Điều gì khiến bạn phải dừng lại cân nhắc lúc này?"],
  cause: ["Nhìn lại thời điểm mọi chuyện bắt đầu thuận lợi. Yếu tố nào bạn có thể tạo lại?", "Thử nhớ lần đầu vấn đề xuất hiện. Điều gì đã thay đổi ngay trước đó?"],
  hidden: ["Có nguồn hỗ trợ nào bạn chưa nghĩ đến?", "Bạn đang xem điều gì là hiển nhiên dù chưa kiểm chứng?"],
  advice: ["Chọn một việc nhỏ có thể thử ngay rồi quan sát phản hồi.", "Trước khi quyết, hãy kiểm tra lại giả định có ảnh hưởng lớn nhất."],
  outcome: ["Đây là một khả năng thuận lợi nếu bạn duy trì được điều đang có tác dụng.", "Hãy chuẩn bị phương án khác nếu trở ngại này vẫn còn."],
  challenge: ["Một cơ hội cũng có thể đòi hỏi bạn dành thêm thời gian. Bạn có thể thu xếp được không?", "Điểm nào đang cản bạn nhiều nhất, và phần nào bạn có thể thay đổi?"],
  root: ["Giá trị nào khiến chuyện này quan trọng với bạn?", "Có thói quen cũ nào đang khiến bạn lặp lại cùng một khó khăn?"],
  past: ["Lần gần nhất bạn xử lý tốt chuyện tương tự, bạn đã làm gì?", "Kinh nghiệm không vui gần đây có đang ảnh hưởng đến cách bạn nhìn sự việc?"],
  best: ["Thử hình dung kết quả bạn thật sự mong muốn và dấu hiệu để nhận ra nó.", "Ngay cả khi chưa đạt trọn mục tiêu, điều gì vẫn đáng để bạn theo đuổi?"],
  near: ["Tín hiệu nhỏ nào sắp tới sẽ giúp bạn biết mình đang đi đúng hướng?", "Bạn muốn kiểm tra điều gì trước khi đi xa hơn?"],
  self: ["Điểm mạnh nào của bạn có thể phát huy ngay trong tuần này?", "Bạn có đang nhận về mình cả phần trách nhiệm của người khác?"],
  others: ["Bạn có thể nhờ ai góp ý từ kinh nghiệm thực tế?", "Lời khuyên của ai đang tạo áp lực cho bạn? Họ có cùng ưu tiên với bạn không?"],
  hopes: ["Bạn mong điều gì đến mức dễ bỏ qua những dấu hiệu trái chiều?", "Điều bạn sợ đã có bằng chứng hay mới chỉ là một khả năng?"],
} as const satisfies Record<string, Prompt>;

const layouts = {
  five: ["present", "cause", "hidden", "advice", "outcome"],
  celtic: ["present", "challenge", "root", "past", "best", "near", "self", "others", "hopes", "outcome"],
} as const satisfies Record<string, readonly (keyof typeof positionPrompts)[]>;

export type LongSpread = keyof typeof layouts;

export function positionPrompt(shape: LongSpread, index: number, difficult: boolean, guide?: GuideKey): string {
  const role = layouts[shape][index];
  const side = difficult ? 1 : 0;
  if (guide === "quit" && (role === "self" || role === "advice"))
    return difficult ? "Điều khoản nào bạn cần xác nhận bằng văn bản trước khi nghỉ?" : "Bạn muốn công việc tiếp theo mang lại điều gì mà chỗ hiện tại chưa đáp ứng?";
  if (guide) {
    const prompts = guides[guide].prompts;
    if (role === "present") return prompts[0][side];
    if (role === "challenge" || role === "hidden") return prompts[1][side];
    if (role === "self" || role === "advice") return prompts[2][side];
  }
  return positionPrompts[role][side];
}
