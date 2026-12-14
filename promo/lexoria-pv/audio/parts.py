def intro(s):
    # Five three-second cuts. Glyph > seven lights > destruction > three sigils > waking.
    s.sweep(.49,.8,.46)
    s.a(.075,'choir',62,3.2,.35,.21)
    s.a(.48,'bell',74,2.6,.78,-.1)
    s.a(.53,'sub',38,2.3,.61)
    s.line(.76,[69,74,76,81],.29,'harp',.44,1.6,.16)
    s.stars(1.53,1.36,[86,93,88,90,81,93,98,95],.36)
    s.sweep(2.95,1.4,.84)
    s.hit(2.95,1.14,29)
    s.bed(2.94,1.5,[41,48,57,65],.63)
    s.bed(4.44,1.52,[46,53,60,65],.59)
    s.brass(3,[53,57,60],1.54,.38)
    s.line(3.04,[74,77,81,84,81,86,89],.29,'glass',.49,1.1)
    s.line(3.02,[50,57,65,57,53,60,65,60],.375,'ost',.48,.39)
    s.sweep(5.95,1.4,.78)
    s.hit(5.98,1.8,26)
    s.a(6.07,'tear',55,.57,.53,.31,True)
    s.a(6.22,'tear',42,.32,.41,-.4,True)
    s.a(6.06,'brass',38,1.7,.66)
    s.a(6.08,'string',39,1.85,.32)
    s.a(6.17,'piano',38,2,.74)
    s.sweep(8,1.22,.74)
    s.hit(7.99,1.34,33)
    s.brass(8,[45,52,61],.83,.66)
    for i,t in enumerate((9,9.64,10.28)):
        s.a(t-.115,'slash',33+i,.35,.53,(-1)**i*.53,True)
        s.hit(t,1,26+i*2)
        s.bed(t,.69,([38,45,53],[41,48,57],[46,53,62])[i],.68)
        s.line(t,[62+i*3,69+i*3,74+i*3],.124,'ost',.46,.22)
    s.line(10.73,[64,69,73,76],.175,'brass',.45,.39)
    s.sweep(11.47,1.25,.53)
    s.hit(11.45,1.9,26)
    s.a(11.7,'bell',81,2.26,.44,.3)
    s.chord(12,2.4,[50,57,62,65],.52,'piano',.055)
    s.bed(12,2.96,[50,57,65,76],.38,'choir')
    s.stars(12.01,1.42,[81,89,86,93,88,93,95,98],.29)
    s.sweep(13.49,.57,.52)
    s.hit(13.5,.76,26,False)
    s.chord(13.5,1.45,[62,69,74,76],.57,'bell',.023)

def cast(s):
    # Three portraits with distinct timbral palettes and the same rising fifth.
    s.sweep(.55,.89,.53)
    s.hit(.54,.9,28)
    s.a(.05,'choir',64,3.95,.64,.18)
    s.a(.55,'choir',59,3.48,.48,-.36)
    for i,m in enumerate([64,71,76]):
        s.a(.58+i*.91,'glass',m,2,.56,(-1)**i*.36)
        s.a(.58+i*.91,'pizz',m-12,.58,.62)
    s.sweep(4,1.35,.84)
    # 4-17 / Scholar: glockenspiel, strings and clusters of pinpoint glints.
    s.hit(4,.91,28)
    for j,notes in enumerate(([40,47,55,62],[36,43,52,59],[43,50,59,62],[38,45,54,62])):
        a=4+2*j
        s.bed(a,2,notes,.43,'string')
        s.line(a,[notes[1]+12,notes[3],notes[2]+12,notes[3]+12,notes[2]+12,notes[1]+12],.3333,'harp',.52,1.2)
        s.a(a,'bell',notes[3]+12,1.9,.37,.28)
    s.stars(7.85,.9,[83,86,90,93,95],.34)
    s.sweep(12,1.5,1.18)
    s.hit(12,1.31,28)
    s.bed(12,2.5,[40,47,55,62],.62,'vln')
    s.bed(14.5,2.5,[36,43,52,59],.64,'vln')
    s.stars(12.05,1.35,[74,76,79,83,86,88,91,95,98],.52,'glass')
    s.line(12,[52,59,64,67,71,76,79,83,86,88],.25,'piano',.59,1.27)
    s.brass(14.43,[48,55,64],2,.44)
    s.a(16.38,'slash',49,.71,.3,-.31,True)
    # 17-30 / Chronomage: ticking clock, dotted phrases, a rewind lead-in.
    s.hit(17,.95,33)
    for i in range(24):s.a(17+i/3,'tick',45+i%2,.13,.47 if not i%3 else .63,-.49 if i%2 else .49,True)
    for j,notes in enumerate(([45,52,60,67],[41,48,57,64],[38,45,53,60],[40,47,56,64])):
        a=17+2*j
        s.bed(a,2,notes,.31,'choir')
        s.line(a,[notes[0]-12]*4,.5,'pulse',.74,.48)
        s.line(a+.18,[notes[2],notes[1]+12,notes[2]+12,notes[3],notes[2]+12,notes[1]+12],1/3,'pluck',.55,.51)
        s.a(a,'piano',notes[2]+12,1.49,.41)
    for i,m in enumerate((81,79,76,72,69,67,64,60)):
        s.a(23.38+i*.187,'bell',m,.3,.44,-.37+i*.11,True,True)
    s.sweep(25,1.54,.81)
    s.hit(25,1.3,33)
    s.bed(25,2.5,[45,52,60,64],.52,'string')
    s.bed(27.5,2.5,[43,50,59,62],.52,'string')
    s.drums(25,5,.416667,.55,1)
    s.line(25,[69,76,81,79,76,72,74,71,67,69,64,67],5/12,'glass',.53,1.1)
    s.sweep(30,1.38,.65)
    # 30-43 / Warden: heartbeat, basses and a solemn three-horn call.
    s.hit(30,1.24,26)
    for j,notes in enumerate(([38,45,53,60],[34,41,50,57],[36,43,52,55],[33,40,49,57])):
        a=30+2*j
        s.bed(a,2,notes,.51,'string')
        s.a(a,'tom',35,.87,.7)
        s.a(a+.29,'tom',40,.69,.43,-.2)
        s.a(a+.98,'piano',notes[3],1.47,.53,.38)
        if j<3:s.brass(a+.02,[notes[1],notes[2]],1.6,.37)
    s.a(36.83,'brass',45,1,.57)
    s.sweep(38,1.53,.86)
    s.hit(38,1.59,26)
    s.a(38.02,'bell',62,3,.71,.08,True)
    s.bed(38,2.5,[38,45,53,62],.56)
    s.bed(40.5,2.48,[36,43,52,60],.53)
    s.brass(38,[50,57,62],2.19,.6)
    s.brass(40.5,[48,55,64],1.87,.55)
    s.drums(38,4.9,.5,.53)
    # 43-50 / Convergence: the same motif now in a wide E minor add9.
    s.sweep(43,1.54,.85)
    s.hit(43,1.31,28)
    s.bed(43,2.47,[40,47,55,62],.61)
    s.bed(45.5,2,[36,43,52,59],.58,'vln')
    s.line(43,[64,71,76,78,79,83,88],.32,'harp',.66,1.43)
    s.stars(43.37,2.6,[76,83,88,90,91,95,100],.35)
    s.drums(43,4,.5,.48,0)
    s.brass(43,[52,59,67],1.96,.47)
    s.sweep(47.47,.99,.67)
    s.hit(47.48,1.15,28,False)
    s.chord(47.48,2.5,[52,59,64,71,78],.73,'piano',.026)
    s.a(47.47,'bell',83,2.23,.49)
    s.bed(47.45,2.55,[40,47,55,64],.47,'choir')

def world(s):
    # Prologue — ad lib pedal, lonely high D. The same inversion signs the final page.
    s.bed(.08,6.93,[50,57,64],.31,'choir',False)
    s.a(.53,'glass',74,3.1,.72,-.18)
    s.a(1.31,'piano',50,3.25,.53,.12)
    s.a(2.79,'harp',69,1.94,.42,.23)
    s.a(3.57,'piano',65,2.48,.51,-.25)
    s.a(4.33,'bell',76,2.33,.33,.08)
    s.stars(4.75,2.23,[77,81,86,89,88,93,86],.31)
    s.sweep(7,.98,1.21)
    # Elements — a water-like arpeggio in 6/8 under swelling strings.
    bright=([38,45,53,60],[34,41,50,57],[41,48,57,64],[36,43,52,55])
    s.hit(7,.74,26,False)
    for i,notes in enumerate(bright):
        a=7+2*i
        s.bed(a,2,notes,.41+.038*i,'string')
        b,m,q,h=notes
        s.line(a,[b+12,m+12,q+12,h+12,q+12,m+12],1/3,'harp',.52,1.58,.09)
        if i%2==0:s.a(a+.47,'air',44,2.35,.21,-.14,True)
    s.a(10.94,'glass',81,2,.38)
    s.a(12.24,'vln',72,2.56,.31,-.06)
    s.sweep(15,1.3,1.01)
    # Wordsource — a brass statement doubled by a moving high string line.
    s.hit(15,1.27,26)
    for i,notes in enumerate(bright):
        a=15+2*i
        s.bed(a,2,notes,.55)
        b,m,q,h=notes
        s.line(a,[m,q,h,q,m,q,h,q],.25,'ost',.49,.31,-.16)
        s.brass(a,[b+12,m+12,q+12],1.82,.42)
    s.line(15,[69,0,72,74,77,76,74,0,72,74,0,69,67,64,67,0],.5,'vln',.5,.85,.18)
    s.drums(15,8,.5,.54)
    # Seven memory cards. The eighth note drops out before the fissure.
    s.sweep(23,.88,.67)
    s.hit(23,.74,34)
    s.bed(23,4,[46,53,62,69],.36,'choir')
    s.bed(27,3.74,[45,52,61,64],.38,'string')
    s.line(23.1,[65,69,74,77,81,86,89],.275,'bell',.59,1.83,.17)
    s.stars(24.48,2.34,[89,86,93,81,89,95,93],.3)
    s.chord(26.5,2.5,[53,62,65,69],.43,'piano',.08)
    for i in range(3):
        s.a(27.3+i,'pizz',57-i*2,.64,.48)
        s.a(27.61+i,'pizz',64-i*2,.64,.35,.19)
    s.sweep(30.8,1.14,.95)
    s.mix[round(30.86*24000):]=0
    # Forgetting — torn paper, irregular low rolls and semitone clusters.
    s.hit(31.36,1.56,26)
    s.a(31.4,'tear',36,.87,.45,-.28,True)
    s.a(31.75,'tear',37,.38,.56,.56,True)
    s.a(31.43,'brass',38,2.42,.59)
    s.a(31.46,'vln',63,2.28,.34,-.43)
    s.bed(33.44,3.5,[38,45,51],.51,'string')
    s.a(34,'piano',39,2.76,.6)
    s.a(35.9,'slash',39,1.1,.36,.51,True)
    s.a(36.88,'piano',38,1.38,.61)
    s.a(37.19,'piano',26,1.61,.5)
    s.a(38.08,'air',41,.91,.32,-.52,True,True)
    # The ink monster folds upward: the rhythmic cells contract from 1s to a quarter second.
    s.hit(39,.98,29)
    for i,(b,q) in enumerate([(29,48),(28,46),(26,45),(25,43)]):
        a=39+2*i
        s.bed(a,2,[b+12,q,q+6],.47,'string')
        s.a(a,'horn',b+12,1.76,.47,.13)
        dt=[1,.5,.5,.25][i]
        for j in range(round(2/dt)):
            s.a(a+j*dt,'ost',q if j%2==0 else q-5,.45,.54,-.22)
        s.a(a,'tom',b+7,.87,.79)
        s.a(a+.41,'tom',b+12,.57,.42,-.27)
    s.sweep(47,1.44,1.32)
    # Tower — choir, low horn pedals, then a measured upward scale.
    s.hit(47,1.68,26)
    s.bed(47,4,[38,45,50,57],.58)
    s.bed(47.12,7.88,[57,62,64,69],.3,'choir',False)
    s.bed(51,4,[33,40,49,56],.61)
    s.brass(47,[38,45,50],2.78,.63)
    s.brass(51,[40,45,52],2.14,.47)
    for i in range(8):s.a(47+i,'tom',34 if i%2==0 else 41,.91,.74 if i%2==0 else .43)
    s.line(49.89,[45,50,53,57,61,64,69,73],.625,'vln',.44,.96,.25)
    # Echo-bearers — the original fourth and fifth resolve across three linked attacks.
    s.sweep(55,1.36,1.06)
    s.hit(55,1.4,26)
    for i,notes in enumerate(bright):
        a=55+2*i
        s.bed(a,2,notes,.61)
        b,m,q,h=notes
        s.line(a,[b+12,m+12,q+12,h+12,q+12,m+12,h+12,q+12],.25,'ost',.53,.29,-.12)
        s.brass(a,[b+12,m+12,q+12],1.85,.5)
    s.drums(55,8,.5,.68)
    for i,t in enumerate([55.35,57.08,58.81]):
        s.a(t-.18,'slash',33+i,.39,.53,.44*(-1)**i,True)
        s.a(t,'bell',[74,77,81][i],1.32,.61,(-1)**i*.18)
    s.stars(58.92,2.46,[76,81,86,89,81,95,93],.4)
    s.sweep(61.43,1.2,.59);s.hit(61.43,1.2,31)
    # Between worlds: wind crossing a doorway, then a single ember figure.
    s.bed(63,4,[43,50,58,65],.42,'choir')
    s.a(62.94,'air',38,3.21,.35,-.32,True)
    s.a(64.03,'air',45,3.9,.25,.5,True)
    s.line(63,[67,74,79,81,79,74,70,65],.5,'harp',.54,1.44)
    s.a(66.73,'slash',41,.57,.33,.22,True)
    s.hit(67,.86,34,False)
    s.bed(67,4,[46,53,62,65],.49)
    s.a(67.2,'tear',31,1.27,.16,-.11,True)
    s.line(67.07,[65,69,74,77,76,72,69],.48,'glass',.48,1.89)
    # The salute. No drums here: one cello and an answering piano.
    s.bed(71,3.94,[38,45,53,60],.35)
    s.bed(75,3.92,[34,41,50,57],.32)
    for i,m in enumerate([50,57,65,62,53,57,62,60]):
        s.a(71+.98*i,'piano',m,1.96,.7 if i in (0,3,6) else .45)
    s.a(73.85,'bell',69,2,.42,.34)
    s.a(75,'horn',53,2.73,.34,-.17)
    s.sweep(79,.73,1.19)
    # A breath, an empty dictionary, the first glyph in reverse.
    s.a(79.09,'tom',34,1,.66); s.a(79.4,'tom',39,.69,.44)
    s.bed(79,4,[41,48,57,64],.31,'choir')
    s.bed(83,4,[36,43,52,60],.32,'choir')
    s.chord(79.28,2.68,[53,60,69],.61,'piano',.15)
    s.chord(83,2.42,[48,55,64,67],.54,'piano',.14)
    s.a(84,'tear',32,.57,.11,.17,True)
    s.a(84.21,'air',33,1.04,.19,.42,True)
    s.stars(84.42,2,[81,84,86,88,91],.28)
    s.a(87,'choir',62,6.82,.36,.16)
    s.a(87.01,'sub',38,5.67,.32)
    s.a(87.27,'bell',74,3.04,.41,-.21)
    s.a(89.11,'piano',69,2.57,.38,.06)
    s.a(90.97,'piano',65,2.82,.39)
    s.a(92.43,'piano',64,1.46,.34)
    s.a(94.01,'air',37,.95,.16,.17,True)
    s.a(94.54,'glass',74,3.16,.53,-.18)
    s.bed(94.18,3.52,[50,57,64],.30,'choir',False)
    s.sweep(97.56,.86,.84)
    s.hit(97.58,.99,26,False)
    s.bed(97.58,2.37,[38,45,53,64],.45)
    s.chord(97.64,2.37,[50,57,62,65,74],.54,'piano',.04)
    s.a(97.68,'bell',81,2.27,.44,.21)

def game(s):
    # A tight, dry electronic chamber track. Phrase lengths follow the real cuts
    # rather than a fixed loop: 6 | 7 | 7 | 7 | 7 | 7 | 7 | 8 | 8 | 6 s.
    s.a(.02,'slash',41,.34,.35,.42,True)
    s.chord(.12,2.38,[52,59,66,71],.71,'piano',.095)
    s.line(.31,[76,0,83,81,0,79,76,78],.32,'pluck',.51,.56)
    s.a(1.54,'sub',28,1.33,.52)
    s.a(2.51,'glass',76,1.49,.45,.14)
    s.bed(3,3,[36,43,52],.36,'choir')
    s.line(3,[48,55,64,67,71,76],.5,'pizz',.56,.57)
    s.drums(3,3,.5,.62,1)
    progressions=[
     ([40,47,55,62],[36,43,52,59],[43,50,59,66],[38,45,54,62]),
     ([36,43,52,59],[38,45,54,62],[40,47,55,62],[40,47,55,64]),
     ([40,47,55,62],[38,45,54,62],[36,43,52,59],[35,42,51,59]),
     ([40,47,55,62],[43,50,59,66],[38,45,54,62],[36,43,52,59]),
     ([36,43,52,59],[38,45,54,62],[40,47,55,62],[43,50,59,66]),
     ([45,52,60,67],[36,43,52,59],[43,50,59,66],[38,45,54,62]),
     ([36,43,52,59],[38,45,54,62],[40,47,55,62],[43,50,59,66]),
     ([40,47,55,62],[40,47,55,62],[36,43,52,59],[35,42,51,59])]
    for i,progression in enumerate(progressions):
        t=[6,13,20,27,34,41,48,56][i]; step=.4375 if i<6 else .5
        g=[.67,.5,.69,.79,.78,.52,.69,.83][i]
        s.sweep(t,.80 if i!=7 else 1.41,.41)
        s.hit(t,.76 if i not in [3,4,7] else 1.19,28 if i!=4 else 36,False)
        s.drums(t,16*step,step,g,1 if i<3 or i==5 else 2)
        for j,(b,m,q,h) in enumerate(progression):
            a=t+4*step*j
            if i in (1,5):
                s.chord(a,1.4,[m+12,q+12,h+12],.39,'piano',.022)
                s.a(a,'sub',b-12,step*3.7,.54)
                s.line(a+.5*step,[b+12,q+12,m+12],step,'pizz',.51,.5)
            else:
                s.line(a,[b-12,b,b-12,m-12],step,'bass',.49,step*.94)
                s.a(a+.5*step,'pulse',q,step*2,.29,-.31)
                s.a(a+step*2.5,'pulse',h,step*1.3,.27,.25)
                s.line(a+step*.5,[m+12,q+12,h+12,q+12] if (j+i)%2 else [q+12,m+12,h+12,m+12],step,'pluck',.54,.47,-.14)
            if i in (3,4,7):
                s.bed(a,step*4,[b,m,q,h],.37,'vln',False)
                if i==7:
                    s.brass(a,[b+12,m+12],step*2.6,.48)
                    s.line(a,[b,m,q,m,b,m,q,m],step*.5,'ost',.48,.26,.37)
            if i==6:
                s.bed(a,2,[b,m,q,h],.33,'choir',False)
                s.line(a,[q+12,h+12,q+12,m+12],step,'harp',.54,1.04,.17)
        s.a(t+step*14,'snare',42,.42,.26,-.3)
        s.a(t+step*14.5,'snare',42,.42,.28,.3)
        s.a(t+step*15,'snare',42,.42,.38,-.3)
    # Three role flashes, tear and deal, visible hits, two-sided reaction, and sentence burst.
    for j,t in enumerate([6.63,8.36,10.12]):
        s.a(t,'glass',[76,79,83][j],1.28,.47,.23,True)
    s.a(13.49,'tear',45,.60,.43,.21,True)
    s.a(13.85,'slash',42,.62,.35,-.35,True)
    s.stars(14.21,1.25,[76,79,83,86,88],.51,'glass')
    s.a(16.53,'slash',38,.21,.41,.31,True)
    s.a(17.97,'slash',38,.24,.41,.31,True)
    s.a(21.34,'tick',52,.12,.36,-.32,True)
    s.hit(23.46,.78,35,False)
    s.line(23.48,[71,76,79],.125,'bell',.42,1.33)
    s.a(27.65,'slash',49,.3,.58,.21,True)
    s.line(27.74,[69,76,81],.19,'glass',.49,.84)
    s.sweep(30.54,.94,.64)
    s.hit(30.55,1.24,28)
    s.stars(30.6,1.04,[81,86,88,91,95],.39)
    for i in range(3):s.a(34.62+.55*i,'pizz',64+i*3,.41,.53,-.19,True)
    s.sweep(36.48,1.3,.78)
    s.hit(36.49,1.19,28)
    s.line(36.58,[64,67,71,74,76,79,83,86],.166,'harp',.61,1.29)
    s.chord(37.47,1.65,[52,59,67,74],.39,'bell')
    # Shop, map, boss, cooldown and exact reprise of the opening signature.
    s.a(43.1,'bell',83,.64,.42,-.25,True)
    s.a(43.23,'bell',88,.81,.39,-.06,True)
    s.a(45.86,'glass',76,1.27,.41,.26,True)
    for t in (49,51,53,55):s.a(t,'tom',41,.59,.49,-.28)
    s.hit(57.98,.65,28)
    s.a(59.21,'slash',42,.52,.51,.2,True)
    s.hit(60,1.18,28)
    s.sweep(62,1.1,.75)
    s.hit(62,1.18,35)
    s.a(63.67,'slash',37,.45,.39,.23,True)
    s.bed(64,5.87,[40,47,55,62],.39,'choir')
    s.chord(64.02,2.66,[52,59,66,71],.71,'piano',.092)
    s.line(64.27,[76,0,83,81,0,79,76,78],.32,'harp',.48,1.36)
    s.sweep(67.83,.67,.57)
    s.hit(67.85,.7,28,False)
    s.chord(67.86,2.14,[52,59,64,71,78],.49,'piano')
    s.a(67.87,'bell',83,2.13,.43)
