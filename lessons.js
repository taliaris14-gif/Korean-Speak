// Korean Speak course content.
// Lesson 1 lines came from Yukie's plan. Lessons 2-10 are Claude drafts (draft: true) until a Korean speaker checks them.
// Each line: id (unique), en (meaning), polite {ko, romText, rom?}, optional casual {...}, use {polite, casual?},
// optional alts: other ways the phone may write a correct answer (like digits for numbers).
// Chat turns: {buddy: id, you: id} = Dalgi says a line, you answer. {quiz: id} = you say it from memory.
window.KS_COURSE = (function () {
  function P(ko, romText, rom) { return { ko: ko, romText: romText, rom: rom }; }

  var nums = [
    ["one", 1, "하나", "hana", "일", "il"], ["two", 2, "둘", "dul", "이", "i"], ["three", 3, "셋", "set", "삼", "sam"],
    ["four", 4, "넷", "net", "사", "sa"], ["five", 5, "다섯", "daseot", "오", "o"], ["six", 6, "여섯", "yeoseot", "육", "yuk"],
    ["seven", 7, "일곱", "ilgop", "칠", "chil"], ["eight", 8, "여덟", "yeodeol", "팔", "pal"], ["nine", 9, "아홉", "ahop", "구", "gu"],
    ["ten", 10, "열", "yeol", "십", "sip"]
  ].map(function (n) {
    return { id: "n-" + n[0], en: String(n[1]) + " (" + n[0] + ")",
      polite: P(n[2], n[3]), casual: P(n[4], n[5]), alts: [String(n[1])],
      use: { polite: "You're counting things out loud, like apples in a bag. Say " + n[1] + ".",
             casual: "You're reading a date, a price or a phone number. Say " + n[1] + "." } };
  });

  return [
    { id: "l1", unit: "Unit 1 · First words", title: "Lesson 1 · Meeting someone", labels: ["Polite", "With friends"],
      lines: [
        { id: "hello", en: "Hello",
          polite: P("안녕하세요", "annyeonghaseyo", ["an", "nyeong", "ha", "se", "yo"]),
          casual: P("안녕", "annyeong", ["an", "nyeong"]),
          use: { polite: "You walk into a little shop in Seoul. Greet the owner.", casual: "You run into a friend on the street. Say hi." } },
        { id: "name", en: "What's your name?",
          polite: P("이름이 뭐예요?", "ireumi mwoyeyo?", ["i", "reu", "mi", "mwo", "ye", "yo"]),
          casual: P("이름이 뭐야?", "ireumi mwoya?", ["i", "reu", "mi", "mwo", "ya"]),
          use: { polite: "A new classmate sits next to you. Ask their name.", casual: "Your friend brings a friend along. Ask their name, casually." } },
        { id: "me", en: "I'm Talia",
          polite: P("저는 탈리아예요", "jeoneun talliayeyo", ["jeo", "neun", "tal", "li", "a", "ye", "yo"]),
          casual: P("난 탈리아야", "nan talliaya", ["nan", "tal", "li", "a", "ya"]),
          use: { polite: "The classmate just asked your name. Tell them.", casual: "Your new friend asks your name. Tell them, casually." } },
        { id: "nice", en: "Nice to meet you",
          polite: P("만나서 반가워요", "mannaseo bangawoyo", ["man", "na", "seo", "ban", "ga", "wo", "yo"]),
          casual: P("만나서 반가워", "mannaseo bangawo", ["man", "na", "seo", "ban", "ga", "wo"]),
          use: { polite: "You both know each other's names now. Say it's nice to meet them.", casual: "Tell your new friend it's nice to meet them, casually." } }
      ],
      convo: [{ buddy: "hello", you: "hello" }, { buddy: "name", you: "me" }, { buddy: "nice", you: "nice" }] },

    { id: "l2", draft: true, unit: "Unit 1 · First words", title: "Lesson 2 · Must-know words", labels: ["Polite", "With friends"],
      lines: [
        { id: "yes", en: "Yes", polite: P("네", "ne"), casual: P("응", "eung"), alts: ["예"],
          use: { polite: "The cashier asks if you want a bag. Say yes.", casual: "Your friend asks if you're hungry. Say yes." } },
        { id: "no", en: "No", polite: P("아니요", "aniyo"), casual: P("아니", "ani"),
          use: { polite: "A waiter asks if you're done. You're not. Say no.", casual: "Your friend asks if you're tired. Say no." } },
        { id: "thanks", en: "Thank you", polite: P("감사합니다", "gamsahamnida"), casual: P("고마워", "gomawo"),
          use: { polite: "A stranger holds the door for you. Thank them.", casual: "Your friend buys you a coffee. Thank them." } },
        { id: "sorry", en: "I'm sorry", polite: P("죄송합니다", "joesonghamnida"), casual: P("미안해", "mianhae"),
          use: { polite: "You bump into someone on the subway. Apologize.", casual: "You're late to meet a friend. Say sorry." } },
        { id: "okay", en: "It's okay / I'm fine", polite: P("괜찮아요", "gwaenchanayo"), casual: P("괜찮아", "gwaenchana"),
          use: { polite: "Someone apologizes to you. Tell them it's okay.", casual: "Your friend asks if you're alright. Say you're fine." } },
        { id: "moment", en: "Just a moment", polite: P("잠깐만요", "jamkkanmanyo"), casual: P("잠깐만", "jamkkanman"),
          use: { polite: "The waiter is ready to take your order. Ask for a moment.", casual: "Your friend wants to leave, but you need your bag. Ask them to wait." } }
      ],
      convo: [{ quiz: "thanks" }, { quiz: "sorry" }, { buddy: "sorry", you: "okay" }, { quiz: "moment" }] },

    { id: "l3", draft: true, unit: "Unit 1 · First words", title: "Lesson 3 · Numbers 1 to 10", labels: ["Counting", "Dates & money"],
      lines: nums,
      convo: [{ quiz: "n-three" }, { quiz: "n-seven" }, { quiz: "n-five" }, { quiz: "n-ten" }] },

    { id: "l4", draft: true, unit: "Unit 1 · First words", title: "Lesson 4 · People",
      lines: [
        { id: "friend", en: "Friend", polite: P("친구", "chingu"), use: { polite: "Point to your buddy in a photo and say: friend." } },
        { id: "teacher", en: "Teacher", polite: P("선생님", "seonsaengnim"), use: { polite: "You need to get your teacher's attention. Call out: teacher." } },
        { id: "mom", en: "Mom", polite: P("엄마", "eomma"), use: { polite: "In a drama, a kid runs home yelling for mom. Say it." } },
        { id: "dad", en: "Dad", polite: P("아빠", "appa"), use: { polite: "You're showing a family photo. Point to dad." } },
        { id: "unni", en: "Older sister (a woman says it)", polite: P("언니", "eonni"), use: { polite: "You call out to an older girl friend. Say it." } },
        { id: "oppa", en: "Older brother (a woman says it)", polite: P("오빠", "oppa"), use: { polite: "The K-drama classic: call to an older guy friend." } }
      ],
      convo: [{ quiz: "friend" }, { quiz: "teacher" }, { quiz: "unni" }, { quiz: "oppa" }] },

    { id: "l5", draft: true, unit: "Unit 1 · First words", title: "Lesson 5 · Food and drink", labels: ["Polite", "With friends"],
      lines: [
        { id: "water", en: "Water", polite: P("물", "mul"), use: { polite: "You're thirsty at a restaurant. Say: water." } },
        { id: "rice", en: "Rice / a meal", polite: P("밥", "bap"), use: { polite: "It's dinner time. Say the word for a meal." } },
        { id: "coffee", en: "Coffee", polite: P("커피", "keopi"), use: { polite: "At a café, say what you want: coffee." } },
        { id: "kimchi", en: "Kimchi", polite: P("김치", "gimchi"), use: { polite: "Name the red side dish on every table." } },
        { id: "ramyeon", en: "Ramyeon", polite: P("라면", "ramyeon"), use: { polite: "Late-night drama snack at the convenience store. Name it." } },
        { id: "tasty", en: "It's delicious", polite: P("맛있어요", "masisseoyo"), casual: P("맛있어", "masisseo"),
          use: { polite: "Your friend's mom made you dinner. Tell her it's delicious.", casual: "You share chips with a friend. Say they're good." } }
      ],
      convo: [{ quiz: "water" }, { quiz: "coffee" }, { quiz: "ramyeon" }, { quiz: "tasty" }] },

    { id: "l6", draft: true, unit: "Unit 1 · First words", title: "Lesson 6 · K-drama words",
      lines: [
        { id: "really", en: "Really?", polite: P("진짜?", "jinjja?"), use: { polite: "Your friend says they met a famous actor. React." } },
        { id: "daebak", en: "Awesome / no way", polite: P("대박", "daebak"), use: { polite: "You just won free tickets. React." } },
        { id: "rUokay", en: "Are you okay?", polite: P("괜찮아?", "gwaenchana?"), use: { polite: "Your friend trips on the stairs. Ask if they're okay." } },
        { id: "letsgo", en: "Let's go", polite: P("가자", "gaja"), use: { polite: "Everyone's ready. Tell your friends: let's go." } },
        { id: "aigo", en: "Oh my / oof", polite: P("아이고", "aigo"), use: { polite: "You drop your whole tray. React like a drama grandma." } },
        { id: "saranghae", en: "I love you", polite: P("사랑해", "saranghae"), use: { polite: "The big drama confession scene. Say it." } }
      ],
      convo: [{ buddy: "daebak", you: "really" }, { buddy: "rUokay", you: "okay" }, { quiz: "letsgo" }, { quiz: "saranghae" }] },

    { id: "l7", draft: true, unit: "Unit 2 · Phrases", title: "Lesson 7 · Did you eat?", labels: ["Polite", "With friends"],
      lines: [
        { id: "ate-q", en: "Did you eat?", polite: P("밥 먹었어요?", "bap meogeosseoyo?"), casual: P("밥 먹었어?", "bap meogeosseo?"),
          use: { polite: "Your coworker comes back from a break. Ask if they ate.", casual: "Your friend calls you at night. Ask if they ate." } },
        { id: "ate-yes", en: "Yes, I ate", polite: P("네, 먹었어요", "ne, meogeosseoyo"), casual: P("응, 먹었어", "eung, meogeosseo"),
          use: { polite: "An older neighbor asks if you ate. You did.", casual: "Your friend asks if you ate. You did." } },
        { id: "notyet", en: "Not yet", polite: P("아직이요", "ajigiyo"), casual: P("아직", "ajik"),
          use: { polite: "Someone asks if you ate lunch. You haven't.", casual: "Your friend asks if you ate. Not yet." } }
      ],
      convo: [{ buddy: "ate-q", you: "ate-yes" }, { buddy: "ate-q", you: "notyet" }, { quiz: "ate-q" }] },

    { id: "l8", draft: true, unit: "Unit 2 · Phrases", title: "Lesson 8 · Ordering food",
      lines: [
        { id: "this", en: "This one, please", polite: P("이거 주세요", "igeo juseyo"), use: { polite: "You point at a picture on the menu. Order it." } },
        { id: "water-pl", en: "Water, please", polite: P("물 좀 주세요", "mul jom juseyo"), use: { polite: "Your food is spicy. Ask for water." } },
        { id: "howmuch", en: "How much is it?", polite: P("얼마예요?", "eolmayeyo?"), use: { polite: "At a street food stall, ask the price." } },
        { id: "check", en: "The check, please", polite: P("계산해 주세요", "gyesanhae juseyo"), use: { polite: "You're done eating. Ask to pay." } }
      ],
      convo: [{ quiz: "this" }, { quiz: "water-pl" }, { quiz: "howmuch" }, { quiz: "check" }] },

    { id: "l9", draft: true, unit: "Unit 2 · Phrases", title: "Lesson 9 · Making plans", labels: ["Polite", "With friends"],
      lines: [
        { id: "free", en: "Are you free tomorrow?", polite: P("내일 시간 있어요?", "naeil sigan isseoyo?"), casual: P("내일 시간 있어?", "naeil sigan isseo?"),
          use: { polite: "You want to invite a classmate somewhere. Ask if they're free tomorrow.", casual: "Ask your friend if they're free tomorrow." } },
        { id: "together", en: "Let's go together", polite: P("같이 가요", "gachi gayo"), casual: P("같이 가자", "gachi gaja"),
          use: { polite: "You're both heading to the same café. Suggest going together.", casual: "Tell your friend: let's go together." } },
        { id: "whattime", en: "What time should we meet?", polite: P("몇 시에 만나요?", "myeot sie mannayo?"), casual: P("몇 시에 만나?", "myeot sie manna?"),
          use: { polite: "The plan is set. Ask what time to meet.", casual: "Ask your friend what time you're meeting." } },
        { id: "good", en: "Sounds good", polite: P("좋아요", "joayo"), casual: P("좋아", "joa"),
          use: { polite: "Someone suggests a plan you like. Agree.", casual: "Your friend suggests pizza. Agree." } }
      ],
      convo: [{ quiz: "free" }, { buddy: "together", you: "good" }, { quiz: "whattime" }] },

    { id: "l10", draft: true, unit: "Unit 2 · Phrases", title: "Lesson 10 · How I feel", labels: ["Polite", "With friends"],
      lines: [
        { id: "hungry", en: "I'm hungry", polite: P("배고파요", "baegopayo"), casual: P("배고파", "baegopa"),
          use: { polite: "It's past lunch time. Tell your coworker you're hungry.", casual: "Tell your friend you're starving." } },
        { id: "tired", en: "I'm tired", polite: P("피곤해요", "pigonhaeyo"), casual: P("피곤해", "pigonhae"),
          use: { polite: "After a long shift, tell someone you're tired.", casual: "Tell your friend you're so tired." } },
        { id: "happy", en: "I'm happy", polite: P("행복해요", "haengbokaeyo"), casual: P("행복해", "haengbokae"),
          use: { polite: "Someone asks how you feel today. You're happy.", casual: "Tell your friend you're happy right now." } }
      ],
      convo: [{ quiz: "hungry" }, { quiz: "tired" }, { quiz: "happy" }, { buddy: "ate-q", you: "hungry" }] }
  ];
})();
