# 05/12: đáp án đúng (theo CODE / RLS đã kiểm, không theo ý ChatGPT đoán) cho bộ gpt_app200 — id câu → các FAQ chấp nhận được
# (hoặc "re:<regex>" khi câu đáp đúng không phải một FAQ). Chấm: python3 -I app_check.py out/gpt_app200_<tag>.json
M = r"""001 register|002 approve|003 age|004 google|005 forgot,forgotnoemail|006 username|007 deleteacc|008 logout|009 free|010 free,membership,memberexp
011 membership|012 memberexp|013 install|014 update|015 theme|016 theme|017 timezone|018 notif|019 locperm|020 activestatus
021 activestatus|022 pages|023 pages,privacy|024 multidevice|025 approve,rejected|026 avatar|027 approve|028 rejected|029 deleterestore,deleteacc|030 points
031 search,re:ghé mấy chỗ|032 search|033 nearby|034 openhours|035 nearby,search|036 search,follow|037 review|038 reviewreply,re:bấm \*\*Trả lời\*\*|039 follow|040 follow,friends,followstate
041 regulars|042 nofav|043 search,re:tìm nhà nghỉ|044 search,re:thiết kế|045 search|046 bizedit,bizlocation|047 reviewdel|048 bizfollowers|049 search|050 report
051 bizcreate|052 bizonline|053 bizmulti|054 bizcreate,bizstatus,approve|055 bizedit|056 bizphotos|057 bizonline|058 bizlocation|059 bizoffer|060 bizbroadcast
061 pin|062 bizpin|063 pin|064 offerbad|065 claimexp|066 claimexp|067 claim|068 membership,offerlocked|069 membership,bizoffer|070 bizdelete,re:chưa có chức năng thêm nhân viên
071 bizdelete|072 regulars|073 claimexp,claim|074 claimexp|075 quetjob,community|076 quetwhat|077 quetlimit|078 quetlimit,membership|079 quetlimit|080 quetfilter
081 quetlikes,quetundo|082 quetundo|083 quetundo|084 quetconnect,quetlikes|085 quetmanage,quetneeds|086 quetneeds,quetmanage|087 quetneeds|088 quetprivacy|089 quetlikes|090 unmatch
091 ridebook|092 ridprice|093 ridprice|094 ridepay|095 ridepay,free,ridprice|096 ridecancel|097 ridetrack|098 ridedriver|099 ridprice,ridepay,free|100 ridprice
101 ridebook|102 ridprice|103 ridprice,report|104 tip|105 ridepay|106 report,ridecancel|107 msgstart|108 group|109 msgfeatures|110 novideo
111 call|112 call|113 msgmanage|114 msgmanage|115 msgmanage,deleteconvo2|116 msgstatus|117 msgstatus|118 block|119 block|120 block
121 block|122 block,blockold|123 block,blockold|124 report|125 report|126 blockold|127 deleteconvo2|128 deleteconvo2,msgfeatures|129 chatsearch,absent|130 absent
131 community|132 community|133 community|134 community|135 approve,community|136 community,quettrade|137 quettrade,community|138 community|139 community|140 community,approve
141 avatar,profileview,status|142 friends|143 friends|144 follow,friends|145 wall|146 wall,postphotos|147 novideo,photoquality|148 photoquality|149 postphotos,wall|150 postphotos
151 postphotos|152 postphotos|153 postrestore|154 postviews|155 postviews,wall|156 novideo|157 hidepost|158 photoremove|159 postpublic,hidepost|160 postpublic
161 absent,deleteacc|162 postpublic,hidepost|163 absent|164 absent|165 absent|166 pages,notif|167 pages|168 report,pages|169 pages|170 questline
171 lomi|172 lomi,re:không dùng AI tạo chữ|173 lomi,re:không dùng AI tạo chữ|174 re:không tự đặt xe|175 privacy|176 notif|177 activestatus|178 activestatus|179 absent,postviews|180 absent
181 password|182 forgot|183 username|184 approve,community|185 activestatus|186 photoquality|187 wall,postphotos|188 postrestore|189 block|190 quetundo
191 quetlimit|192 claimexp|193 novideo|194 msgstatus|195 quetundo|196 block,blockold|197 deleteconvo2|198 absent|199 ridetrack|200 novideo"""
EXP = {}
for line in M.split("\n"):
    for it in line.split("|"):
        k, v = it.split(" ", 1)
        EXP["APP-" + k] = v.split(",")
