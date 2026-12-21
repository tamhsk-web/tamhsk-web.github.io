// Ngân hàng câu hỏi HSK 1 - HSK 4 chuẩn hóa
// skill: 'vocab' | 'fill' | 'grammar' | 'reading'
window.DEFAULT_HSK_QUESTIONS = [
  // ==================== HSK 1 ====================
  {
    id: "hsk1-v1",
    level: 1,
    skill: "vocab",
    prompt: "Từ tiếng Trung nào có nghĩa là 'cảm ơn'?",
    zh: "Cảm ơn",
    pinyin: "xièxie",
    options: ["谢谢", "再见", "对不起", "没关系"],
    answer: 0,
    explain: "谢谢 (xièxie) = cảm ơn; 再见 = tạm biệt; 对不起 = xin lỗi; 没关系 = không sao đâu."
  },
  {
    id: "hsk1-v2",
    level: 1,
    skill: "vocab",
    prompt: "Chọn nghĩa tiếng Việt đúng của từ sau:",
    zh: "老师",
    pinyin: "lǎoshī",
    options: ["Học sinh", "Bác sĩ", "Giáo viên", "Bạn bè"],
    answer: 2,
    explain: "老师 (lǎoshī) nghĩa là giáo viên / thầy cô giáo."
  },
  {
    id: "hsk1-v3",
    level: 1,
    skill: "vocab",
    prompt: "Chọn nghĩa tiếng Việt đúng của từ sau:",
    zh: "明天",
    pinyin: "míngtiān",
    options: ["Hôm qua", "Hôm nay", "Ngày mai", "Buổi sáng"],
    answer: 2,
    explain: "明天 (míngtiān) = ngày mai; 今天 = hôm nay; 昨天 = hôm qua."
  },
  {
    id: "hsk1-f1",
    level: 1,
    skill: "fill",
    prompt: "Chọn từ thích hợp điền vào chỗ trống:",
    zh: "我___喝茶。",
    pinyin: "Wǒ ___ hē chá.",
    options: ["喜欢", "高兴", "漂亮", "天气"],
    answer: 0,
    explain: "喜欢 (xǐhuan) = thích. Câu hoàn chỉnh: 我喜欢喝茶 (Tôi thích uống trà)."
  },
  {
    id: "hsk1-f2",
    level: 1,
    skill: "fill",
    prompt: "Chọn lượng từ thích hợp điền vào chỗ trống:",
    zh: "桌子上有一___书。",
    pinyin: "Zhuōzi shàng yǒu yī ___ shū.",
    options: ["个", "本", "杯", "岁"],
    answer: 1,
    explain: "本 (běn) là lượng từ dùng cho sách, vở (一本书 = một quyển sách)."
  },
  {
    id: "hsk1-f3",
    level: 1,
    skill: "fill",
    prompt: "Chọn từ thích hợp điền vào chỗ trống:",
    zh: "他___北京工作。",
    pinyin: "Tā ___ Běijīng gōngzuò.",
    options: ["是", "在", "有", "回"],
    answer: 1,
    explain: "Cấu trúc 在 + địa điểm + động từ: 他在北京工作 (Anh ấy làm việc ở Bắc Kinh)."
  },
  {
    id: "hsk1-g1",
    level: 1,
    skill: "grammar",
    prompt: "Chọn câu đúng ngữ pháp tiếng Trung:",
    zh: "Hỏi tên một cách lịch sự",
    pinyin: "Xuǎnzé zhèngquè de jùzi",
    options: [
      "你叫什么名字？",
      "你什么叫名字？",
      "你名字叫什么？",
      "什么你叫名字？"
    ],
    answer: 0,
    explain: "Trật tự chuẩn trong tiếng Trung: Chủ ngữ + 叫 + 什么名字？"
  },
  {
    id: "hsk1-g2",
    level: 1,
    skill: "grammar",
    prompt: "Chọn câu diễn đạt đúng 'Hôm nay là thứ mấy?':",
    zh: "Hôm nay là thứ mấy?",
    pinyin: "Jīntiān xīngqī jǐ?",
    options: [
      "今天几星期？",
      "今天星期几？",
      "星期几今天是？",
      "今天是几星期？"
    ],
    answer: 1,
    explain: "Để hỏi thứ trong tuần, dùng 星期几 (xīngqī jǐ) đặt sau danh từ thời gian: 今天星期几？"
  },
  {
    id: "hsk1-r1",
    level: 1,
    skill: "reading",
    passage: "我叫大卫，我是学生。我家有四口人：爸爸、妈妈、妹妹和我。我爸爸是医生，妈妈是老师。",
    prompt: "Bố của David (大卫) làm nghề gì?",
    zh: "大卫的爸爸做什么工作？",
    pinyin: "Dàwèi de bàba zuò shénme gōngzuò?",
    options: ["老师 (Giáo viên)", "学生 (Học sinh)", "医生 (Bác sĩ)", "司机 (Tài xế)"],
    answer: 2,
    explain: "Trong đoạn văn có câu: 我爸爸是医生 (Bố tôi là bác sĩ)."
  },
  {
    id: "hsk1-r2",
    level: 1,
    skill: "reading",
    passage: "今天天气很好，不冷也不热。下午三点，我和朋友去商店买水果。",
    prompt: "Họ đi cửa hàng lúc mấy giờ?",
    zh: "他们几点去商店？",
    pinyin: "Tāmen jǐ diǎn qù shāngdiàn?",
    options: ["上午三点 (3h sáng)", "下午两点 (2h chiều)", "下午三点 (3h chiều)", "晚上三点 (3h tối)"],
    answer: 2,
    explain: "Đoạn văn nêu rõ: 下午三点，我和朋友去商店买水果 (3 giờ chiều tôi và bạn đi cửa hàng mua hoa quả)."
  },

  // ==================== HSK 2 ====================
  {
    id: "hsk2-v1",
    level: 2,
    skill: "vocab",
    prompt: "Chọn nghĩa tiếng Việt đúng của từ sau:",
    zh: "准备",
    pinyin: "zhǔnbèi",
    options: ["Kết thúc", "Chuẩn bị", "Bắt đầu", "Giới thiệu"],
    answer: 1,
    explain: "准备 (zhǔnbèi) nghĩa là chuẩn bị."
  },
  {
    id: "hsk2-v2",
    level: 2,
    skill: "vocab",
    prompt: "Chọn nghĩa tiếng Việt đúng của từ sau:",
    zh: "便宜",
    pinyin: "piányi",
    options: ["Đắt đỏ", "Tiện lợi", "Rẻ", "Bận rộn"],
    answer: 2,
    explain: "便宜 (piányi) = rẻ; trái nghĩa với 贵 (guì = đắt). Đừng nhầm với 方便 (tiện lợi)."
  },
  {
    id: "hsk2-v3",
    level: 2,
    skill: "vocab",
    prompt: "Từ nào có nghĩa là 'sân bay'?",
    zh: "Sân bay",
    pinyin: "jīchǎng",
    options: ["火车站", "机场", "宾馆", "教室"],
    answer: 1,
    explain: "机场 (jīchǎng) = sân bay; 火车站 = ga tàu hỏa; 宾馆 = khách sạn; 教室 = phòng học."
  },
  {
    id: "hsk2-f1",
    level: 2,
    skill: "fill",
    prompt: "Chọn từ thích hợp điền vào chỗ trống:",
    zh: "我___去过中国，但是我想去。",
    pinyin: "Wǒ ___ qùguo Zhōngguó, dànshì wǒ xiǎng qù.",
    options: ["不", "没", "别", "很"],
    answer: 1,
    explain: "Phủ định của cấu trúc đã từng (V + 过) phải dùng 没 (méi), không dùng 不."
  },
  {
    id: "hsk2-f2",
    level: 2,
    skill: "fill",
    prompt: "Chọn từ thích hợp điền vào chỗ trống:",
    zh: "哥哥___我高一点儿。",
    pinyin: "Gēge ___ wǒ gāo yīdiǎnr.",
    options: ["比", "从", "向", "离"],
    answer: 0,
    explain: "Câu so sánh hơn dùng chữ 比 (bǐ): A + 比 + B + Tính từ."
  },
  {
    id: "hsk2-f3",
    level: 2,
    skill: "fill",
    prompt: "Chọn từ thích hợp điền vào chỗ trống:",
    zh: "外边下雨了，你___忘了带伞。",
    pinyin: "Wàibiān xiàyǔ le, nǐ ___ wàng le dài sǎn.",
    options: ["别", "最", "就", "已经"],
    answer: 0,
    explain: "别 (bié) = đừng. 别忘了带伞 = Đừng quên mang ô."
  },
  {
    id: "hsk2-g1",
    level: 2,
    skill: "grammar",
    prompt: "Chọn câu sử dụng bổ ngữ trạng thái (得) đúng:",
    zh: "Anh ấy chạy rất nhanh.",
    pinyin: "Tā pǎo de hěn kuài.",
    options: [
      "他跑很快得。",
      "他得跑很快。",
      "他跑得很快。",
      "他很快跑得。"
    ],
    answer: 2,
    explain: "Cấu trúc bổ ngữ trạng thái: Động từ + 得 + 很 + Tính từ (他跑得很快)."
  },
  {
    id: "hsk2-g2",
    level: 2,
    skill: "grammar",
    prompt: "Chọn câu hỏi khoảng cách đúng ngữ pháp:",
    zh: "Nhà bạn cách công ty có xa không?",
    pinyin: "Nǐ jiā lí gōngsī yuǎn ma?",
    options: [
      "你家离公司远吗？",
      "你家从公司远吗？",
      "你家在公司远吗？",
      "你家比公司远吗？"
    ],
    answer: 0,
    explain: "Dùng giới từ 离 (lí) để diễn tả khoảng cách giữa hai địa điểm: A + 离 + B + 远/近."
  },
  {
    id: "hsk2-r1",
    level: 2,
    skill: "reading",
    passage: "小王每天早上六点起床，然后去公园跑步。他觉得跑步对身体很好，所以刮风下雨的时候他也在家运动。",
    prompt: "Khi trời mưa gió, Tiểu Vương làm gì?",
    zh: "刮风下雨的时候，小王做什么？",
    pinyin: "Guāfēng xiàyǔ de shíhou, Xiǎo Wáng zuò shénme?",
    options: [
      "去公园跑步 (Đi công viên chạy bộ)",
      "在家运动 (Tập thể dục ở nhà)",
      "继续睡觉 (Tiếp tục ngủ)",
      "去医院看病 (Đi bệnh viện khám)"
    ],
    answer: 1,
    explain: "Đoạn văn viết: 刮风下雨的时候他也在家运动 (Khi trời mưa gió anh ấy cũng tập thể dục ở nhà)."
  },
  {
    id: "hsk2-r2",
    level: 2,
    skill: "reading",
    passage: "这件红色的衣服虽然很漂亮，但是有点儿贵。那件白色的便宜多了，我决定买白色的。",
    prompt: "Cuối cùng người nói quyết định mua chiếc áo màu gì?",
    zh: "说话人最后决定买什么颜色的衣服？",
    pinyin: "Shuōhuàrén zuìhòu juédìng mǎi shénme yánsè de yīfu?",
    options: ["红色的 (Màu đỏ)", "黑色的 (Màu đen)", "白色的 (Màu trắng)", "蓝色的 (Màu xanh)"],
    answer: 2,
    explain: "Câu cuối: 我决定买白色的 (Tôi quyết định mua chiếc màu trắng)."
  },

  // ==================== HSK 3 ====================
  {
    id: "hsk3-v1",
    level: 3,
    skill: "vocab",
    prompt: "Chọn nghĩa tiếng Việt đúng của từ sau:",
    zh: "习惯",
    pinyin: "xíguàn",
    options: ["Thói quen / Quen với", "Quan tâm", "Ảnh hưởng", "Thay đổi"],
    answer: 0,
    explain: "习惯 (xíguàn) vừa là danh từ (thói quen) vừa là động từ (quen với việc gì)."
  },
  {
    id: "hsk3-v2",
    level: 3,
    skill: "vocab",
    prompt: "Chọn nghĩa tiếng Việt đúng của từ sau:",
    zh: "担心",
    pinyin: "dānxīn",
    options: ["Yên tâm", "Lo lắng", "Cẩn thận", "Vui mừng"],
    answer: 1,
    explain: "担心 (dānxīn) = lo lắng; 放心 = yên tâm; 小心 = cẩn thận."
  },
  {
    id: "hsk3-v3",
    level: 3,
    skill: "vocab",
    prompt: "Từ nào có nghĩa là 'môi trường'?",
    zh: "Môi trường",
    pinyin: "huánjìng",
    options: ["文化", "环境", "季节", "历史"],
    answer: 1,
    explain: "环境 (huánjìng) = môi trường; 文化 = văn hóa; 季节 = mùa; 历史 = lịch sử."
  },
  {
    id: "hsk3-f1",
    level: 3,
    skill: "fill",
    prompt: "Chọn cặp liên từ thích hợp điền vào chỗ trống:",
    zh: "___天气很冷，___他还是去游泳了。",
    pinyin: "___ tiānqì hěn lěng, ___ tā háishì qù yóuyǒng le.",
    options: [
      "因为……所以……",
      "虽然……但是……",
      "如果……就……",
      "不但……而且……"
    ],
    answer: 1,
    explain: "Vế trước và vế sau mang nghĩa tương phản (trời lạnh nhưng vẫn đi bơi) nên dùng 虽然……但是……"
  },
  {
    id: "hsk3-f2",
    level: 3,
    skill: "fill",
    prompt: "Chọn từ thích hợp điền vào chỗ trống:",
    zh: "请你___桌上的那本书递给我。",
    pinyin: "Qǐng nǐ ___ zhuō shàng de nà běn shū dì gěi wǒ.",
    options: ["被", "把", "对", "跟"],
    answer: 1,
    explain: "Câu chữ 把 (bǎ) nhấn mạnh tác động lên tân ngữ: 把 + Tân ngữ + Động từ + thành phần khác."
  },
  {
    id: "hsk3-f3",
    level: 3,
    skill: "fill",
    prompt: "Chọn từ thích hợp điền vào chỗ trống:",
    zh: "这个地方我来过很多次，非常___。",
    pinyin: "Zhège dìfang wǒ láiguo hěn duō cì, fēicháng ___.",
    options: ["熟悉", "清楚", "简单", "认真"],
    answer: 0,
    explain: "熟悉 (shúxī) = quen thuộc. Đến nhiều lần nên rất quen thuộc với nơi này."
  },
  {
    id: "hsk3-g1",
    level: 3,
    skill: "grammar",
    prompt: "Chọn câu sử dụng bổ ngữ khả năng đúng:",
    zh: "Bài tập nhiều quá, tôi làm không xong.",
    pinyin: "Zuòyè tài duō le, wǒ zuò bu wán.",
    options: [
      "作业太多了，我做不完。",
      "作业太多了，我不做完。",
      "作业太多了，我完不做。",
      "作业太多了，我没做完得。"
    ],
    answer: 0,
    explain: "Bổ ngữ khả năng dạng phủ định: Động từ + 不 + Bổ ngữ kết quả (做不完 = làm không xong)."
  },
  {
    id: "hsk3-g2",
    level: 3,
    skill: "grammar",
    prompt: "Chọn câu sử dụng cấu trúc 越……越…… đúng:",
    zh: "Mưa càng rơi càng lớn.",
    pinyin: "Yǔ yuè xià yuè dà.",
    options: [
      "雨下越大越小。",
      "雨越下越大。",
      "越下雨越大。",
      "雨大越下越。"
    ],
    answer: 1,
    explain: "Cấu trúc 越 A 越 B (càng A càng B): 雨越下越大 (Mưa càng rơi càng to)."
  },
  {
    id: "hsk3-r1",
    level: 3,
    skill: "reading",
    passage: "很多年轻人喜欢在网上买东西，因为网上的东西不仅选择多，而且可以直接送到家里，省去了很多逛街的时间。",
    prompt: "Theo đoạn văn, tại sao nhiều bạn trẻ thích mua sắm trực tuyến?",
    zh: "根据这段话，年轻人为什么喜欢网购？",
    pinyin: "Gēnjù zhè duàn huà, niánqīngrén wèishénme xǐhuan wǎnggòu?",
    options: [
      "因为质量一定最好 (Vì chất lượng chắc chắn tốt nhất)",
      "因为选择多且送货上门，省时间 (Nhiều lựa chọn, giao tận nhà, tiết kiệm thời gian)",
      "因为商店离家太近 (Vì cửa hàng quá gần nhà)",
      "因为朋友都在网上卖东西 (Vì bạn bè đều bán hàng online)"
    ],
    answer: 1,
    explain: "Đoạn văn nêu: 不仅选择多，而且可以直接送到家里，省去了很多逛街的时间."
  },
  {
    id: "hsk3-r2",
    level: 3,
    skill: "reading",
    passage: "学习一门外语最重要的是多听多说，不要怕出错。只有经常练习，你的水平才能慢慢提高。",
    prompt: "Đoạn văn khuyên người học ngoại ngữ điều gì?",
    zh: "这段话主要想告诉我们什么？",
    pinyin: "Zhè duàn huà zhǔyào xiǎng gàosu wǒmen shénme?",
    options: [
      "学外语不能出错 (Học ngoại ngữ không được phép sai)",
      "只需要背单词 (Chỉ cần học thuộc từ mới)",
      "要多听多说，坚持练习 (Cần nghe nói nhiều, kiên trì luyện tập)",
      "外语很难学好 (Ngoại ngữ rất khó học tốt)"
    ],
    answer: 2,
    explain: "Ý chính của đoạn văn là khuyên người học nghe nói nhiều, đừng ngại sai và thường xuyên luyện tập."
  },

  // ==================== HSK 4 ====================
  {
    id: "hsk4-v1",
    level: 4,
    skill: "vocab",
    prompt: "Chọn nghĩa tiếng Việt đúng của từ sau:",
    zh: "适应",
    pinyin: "shìyìng",
    options: ["Thích nghi", "Phản đối", "Từ bỏ", "Khuyến khích"],
    answer: 0,
    explain: "适应 (shìyìng) = thích nghi, thích ứng (ví dụ: 适应新环境 = thích nghi với môi trường mới)."
  },
  {
    id: "hsk4-v2",
    level: 4,
    skill: "vocab",
    prompt: "Chọn nghĩa tiếng Việt đúng của từ sau:",
    zh: "耐心",
    pinyin: "nàixīn",
    options: ["Tự tin", "Kiên nhẫn", "Nhiệt tình", "Nghiêm túc"],
    answer: 1,
    explain: "耐心 (nàixīn) = kiên nhẫn; 自信 = tự tin; 热情 = nhiệt tình; 认真 = nghiêm túc."
  },
  {
    id: "hsk4-v3",
    level: 4,
    skill: "vocab",
    prompt: "Từ nào có nghĩa là 'kinh nghiệm'?",
    zh: "Kinh nghiệm",
    pinyin: "jīngyàn",
    options: ["经过", "经验", "经济", "精彩"],
    answer: 1,
    explain: "经验 (jīngyàn) = kinh nghiệm; 经过 = trải qua; 经济 = kinh tế; 精彩 = đặc sắc."
  },
  {
    id: "hsk4-f1",
    level: 4,
    skill: "fill",
    prompt: "Chọn từ thích hợp điền vào chỗ trống:",
    zh: "___困难再大，我们也要坚持完成任务。",
    pinyin: "___ kùnnan zài dà, wǒmen yě yào jiānchí wánchéng rènwu.",
    options: ["不管", "既然", "由于", "除非"],
    answer: 0,
    explain: "Cấu trúc 不管……也/都…… (Bất kể... cũng/đều...)."
  },
  {
    id: "hsk4-f2",
    level: 4,
    skill: "fill",
    prompt: "Chọn từ thích hợp điền vào chỗ trống:",
    zh: "经过大家的共同努力，这个问题终于得到了___。",
    pinyin: "Jīngguò dàjiā de gòngtóng nǔlì, zhège wèntí zhōngyú dédào le ___.",
    options: ["解决", "解释", "节约", "结束"],
    answer: 0,
    explain: "得到解决 (dédào jiějué) = được giải quyết (cụm cố định trong HSK 4)."
  },
  {
    id: "hsk4-f3",
    level: 4,
    skill: "fill",
    prompt: "Chọn từ thích hợp điền vào chỗ trống:",
    zh: "他平时工作非常___，从来不迟到，也不早退。",
    pinyin: "Tā píngshí gōngzuò fēicháng ___, cónglái bù chídào, yě bù zǎotuì.",
    options: ["负责", "复杂", "丰富", "符合"],
    answer: 0,
    explain: "负责 (fùzé) = có trách nhiệm. Cụm từ 工作负责 = làm việc có trách nhiệm."
  },
  {
    id: "hsk4-g1",
    level: 4,
    skill: "grammar",
    prompt: "Chọn câu sử dụng cấu trúc 既然……就…… đúng:",
    zh: "Đã hứa với người khác thì nhất định phải làm được.",
    pinyin: "Jìrán dāying le biérén, jiù yīdìng yào zuòdào.",
    options: [
      "既然答应了别人，就一定要做到。",
      "既然答应了别人，但是要做到。",
      "即使答应了别人，就一定要做到。",
      "因为答应了别人，还是不能做到。"
    ],
    answer: 0,
    explain: "既然……就…… (Đã... thì...) dùng để đưa ra kết luận hoặc đề nghị dựa trên sự việc đã rõ."
  },
  {
    id: "hsk4-g2",
    level: 4,
    skill: "grammar",
    prompt: "Chọn câu sử dụng 被 (câu bị động) chính xác:",
    zh: "Chiếc cốc trên bàn bị mèo làm vỡ rồi.",
    pinyin: "Zhuōzi shàng de bēizi bèi xiǎomāo dǎpò le.",
    options: [
      "桌子上的杯子被小猫打破了。",
      "小猫被桌子上的杯子打破了。",
      "桌子上的杯子把小猫打破了。",
      "被小猫桌子上的杯子打破了。"
    ],
    answer: 0,
    explain: "Cấu trúc câu bị động: Đối tượng chịu tác động + 被 + Chủ thể gây ra + Động từ + kết quả."
  },
  {
    id: "hsk4-r1",
    level: 4,
    skill: "reading",
    passage: "一个人的成功往往不是偶然的，而是长期坚持和不断积累的结果。很多时候，决定成败的不是聪明程度，而是面对困难时的态度。",
    prompt: "Theo đoạn văn, yếu tố nào thường quyết định thành bại?",
    zh: "根据这段话，很多时候决定成败的是什么？",
    pinyin: "Gēnjù zhè duàn huà, hěn duō shíhou juédìng chéngbài de shì shénme?",
    options: [
      "运气好不好 (May mắn hay không)",
      "聪明程度 (Mức độ thông minh)",
      "面对困难时的态度 (Thái độ khi đối mặt khó khăn)",
      "家庭条件 (Điều kiện gia đình)"
    ],
    answer: 2,
    explain: "Câu cuối nêu rõ: 决定成败的不是聪明程度，而是面对困难时的态度."
  },
  {
    id: "hsk4-r2",
    level: 4,
    skill: "reading",
    passage: "现在不少人工作压力很大，经常熬夜加班。医生提醒大家，睡眠不足不仅会降低工作效率，还会对身体健康造成严重影响，因此一定要养成规律作息的习惯。",
    prompt: "Bác sĩ nhắc nhở mọi người điều gì?",
    zh: "医生提醒大家要注意什么？",
    pinyin: "Yīshēng tíxǐng dàjiā yào zhùyì shénme?",
    options: [
      "每天多加班 (Mỗi ngày tăng ca nhiều hơn)",
      "养成规律作息的习惯 (Hình thành thói quen sinh hoạt điều độ)",
      "不要喝咖啡 (Không được uống cà phê)",
      "换一份轻松的工作 (Đổi công việc nhẹ nhàng)"
    ],
    answer: 1,
    explain: "Đoạn văn kết luận: 因此一定要养成规律作息的习惯 (Vì vậy nhất định phải tạo thói quen ngủ nghỉ điều độ)."
  }
];
