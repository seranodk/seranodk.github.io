# Speedbåd
Sejl en speedbåd i fuld fart gennem checkpoints på åbent hav. Havet og elementerne er lånt fra Øresund 1943.

**Spil:** https://seranodk.github.io/speedbaad/

## Version 0.6
- Alle både er lavet om som relief-modeller med lak, glas, krom, læder, teak og gummi. Lys, spejling og skygger regnes ud fra solen, så de følger med, når båden drejer og krænger
- Ny fiskekutter og ny færge med redningsbåde, skorsten og bildæk. Begge er blevet større
- Skum langs skroget og vandstråle fra skruen ved turbo i stedet for flammer
- Bådene bygges med `kilde/baade.py`, som skriver boats.json. Dataene ligger i index.html

## Version 0.5
- Kameraet er zoomet ud, og mere ud jo hurtigere man sejler. Portene har numre, og pilen viser afstanden
- Nyt hav på grafikkortet (WebGL): bølger, sollys, skyskygger, lavt vand, brænding og skummende kølvand. Uden WebGL bruges den gamle tegning
- Nye øer med strand, græs, skov og huse, nye færger, fiskerbåde og klipper, måger, regn i stormen og projektør om natten
- Kysten passer nu med, hvor man støder på grund

## Version 0.4.2
- Farten sad fast omkring 65–80 knob: loftet uden turbo var for lavt, og små fingerudslag på slideren kostede gas. Nu stiger farten jævnt og lineært op til ca. 105 knob uden turbo (turbo oven i)
- Gassen tabes nu efter hvor hårdt båden faktisk drejer, ikke efter hvor meget man rører ved rattet. Små rettelser koster ingenting
- Slideren har dødzone og er blødere ved små udslag
- Fartmåleren går nu til 140 knob, og stjernegrænserne passer til de nye tider

## Version 0.4.1
- Gassen er rettet: farten stiger jævnt og lineært, så længe man sejler lige ud, og små rettelser af kursen koster ingen fart. Først ved skarpt rat går farten af

## Version 0.4
- Fire pæne både set ovenfra: Racer, Offshore, Gummibåd og Klassiker, med fører, vindrude, motorer og blanke detaljer, og seks farver. Vælg båd med knappen BÅD
- Nyt hav med bølgekamme, solglimt og drivende skyggeskyer
- Nyt kølvand: sammenhængende V-formet skumspor, stævnbølge, vandstænk ved turbo og sprøjt ude i skarpe sving, og båden hælder i sving
- Flottere øer med lavt turkis vand, skum, strand, træer med skygge, fyrtårne (med lyskegle om natten) og små havne med moler
- Bøjer, der vipper på bølgerne og blinker, og en lysende bølge, når man sejler gennem et checkpoint

## Version 0.3
- Ny gas: båden bygger fart op og sejler hurtigere, når den holder lige ud, og gassen går af, jo skarpere og længere man drejer

## Version 0.2
- Styringen sidder nu nederst til venstre, og fartmåleren midt i bunden
- 10 baner: Kronborg Sprint, Hven Rundt, Flinterenden, Tåge ved Saltholm, Kattegat Sprint, Anholt Rundt, Færgeruten, Skærgården, Natsejlads og Storm i Bælthavet
- Baneskærmen kan rulles
- Mere åbent hav: få, spredte øer, og klipper, fiskerbåde og færger er sjældnere

## Version 0.1
- Første udgave: checkpoints, turbo, tid og rekord, kølvand, 4 baner
