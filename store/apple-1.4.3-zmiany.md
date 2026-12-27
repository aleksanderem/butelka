# App Store 1.4.3 — zmiany usuwające treści o alkoholu i piciu

Sprawa: odrzucenie iOS 1.2 (15) z 27.12.2026, wytyczna 1.4.3. Gałąź `fix/apple-1.4.3-alcohol` od `fix/ptl-r8492122` (1d7e917, wersja 1.1.0, iOS build 13).

Uwaga: kodu wersji 1.2 (15) nie ma na GitHubie (najnowsza gałąź to 1.1.0 / build 13). Zmianę trzeba przenieść na kod 1.2 (15), jeśli różni się od tej gałęzi.

Nic nie zostało zgłoszone do Apple ani opublikowane w panelu treści.

## 1. Karty gry (paczka z content API, version 7)

Karty są na serwerze (butelka-admin), nie w repozytorium. Aplikacja filtruje je teraz po stronie klienta: `src/game/alcohol-filter.ts`, wywołanie w `src/game/content-client.ts` (także dla starej paczki z cache). Wynik pierwszej wersji (8070cffe) na paczce version 7: przed 5322 kart, po 5183, usunięte 139. Po poprawce (sekcja 1a): po 5131, usunięte 191.

Usunięte według kategorii: party_melanz 33, party_melanz_hard 30, party_secrets 27, party_improv 16, group_vote_hot 8, no_touch_hot_group 3, party_no_filter 3, couple_explicit_public_risk 2, couple_very_hot_challenges 2, hot_contact_group 2, party_roast 2, after_dark_group 1, classic_no_drama 1, classic_vote 1, couple_explicit_roleplay 1, couple_private_tasks 1, group_private_invite 1, hot_questions_group 1, party_drama 1, party_karaoke 1, teen_creative 1, teen_performance 1.

Trwałe rozwiązanie (do decyzji Alexa): wyłączyć albo przepisać te karty w panelu butelka-admin i opublikować nową paczkę. Lista poniżej jest gotowa do tego kroku.

| cardId                           | przed (PL)                                                                                                                                                     | po                     |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| after_dark_group_r043            | Wypij łyk drinka z ust wybranej osoby — ona trzyma go między wargami, a Ty bierzesz tyle, ile sama zechce Ci oddać.                                            | usunięta z gry (filtr) |
| classic_no_drama_r077            | Wymyśl na poczekaniu nazwę i charakter koktajlu, który najlepiej oddawałby nastrój dzisiejszego wieczoru.                                                      | usunięta z gry (filtr) |
| classic_vote_r025                | Typujcie, kto z grupy najbardziej zmienia się po dwóch piwach, a kto wygląda dokładnie tak samo. Pokażcie obie osoby.                                          | usunięta z gry (filtr) |
| couple_explicit_public_risk_r029 | Zamów drugiej osobie drinka i podając go, szepnij jej do ucha jedną brudną obietnicę na później — tak cicho, żeby barman widział tylko niewinny uśmiech.       | usunięta z gry (filtr) |
| couple_explicit_public_risk_r060 | Zaproponuj toast, którego prawdziwego sensu nie zna nikt poza wami — tak dobrany, żeby druga osoba zarumieniła się, podnosząc kieliszek.                       | usunięta z gry (filtr) |
| couple_explicit_roleplay_r030    | Barman zna jeden drink, który „działa od razu”, i podaje go nieznajomej przy zamkniętym już lokalu; resztę nocy gracie tak, jakby naprawdę zadziałał.          | usunięta z gry (filtr) |
| couple_private_tasks_r046        | Zagłosujcie, które z Was szybciej traci kontrolę pod wpływem dotyku — i właśnie ten ktoś dziś dostaje dłuższą grę wstępną.                                     | usunięta z gry (filtr) |
| couple_very_hot_challenges_r043  | Nalej odrobinę wina na jej skórę i zlizuj je powoli, nie pomijając ani jednej kropli.                                                                          | usunięta z gry (filtr) |
| couple_very_hot_challenges_r047  | Zawiąż jej oczy i podawaj do ust różne rzeczy — kostkę lodu, łyk wina, kawałek owocu — a ona ma zgadnąć, nie patrząc.                                          | usunięta z gry (filtr) |
| group_private_invite_r060        | Zdradź, do kogo z grupy podszedłbyś z drinkiem jako pretekstem, gdybyś chciał tylko zostać przy nim chwilę dłużej.                                             | usunięta z gry (filtr) |
| group_vote_hot_r026              | Typujcie osobę, która uprawiała seks w najdziwniejszym miejscu — wskazany zdradza miejsce albo dopłaca łykiem.                                                 | usunięta z gry (filtr) |
| group_vote_hot_r032              | Głosowanie: kto najchętniej zgodziłby się tu na trójkąt? Wytypowany odpowiada szczerze albo bierze łyka.                                                       | usunięta z gry (filtr) |
| group_vote_hot_r046              | Typujcie osobę, która zrobiłaby tu najwięcej, gdyby nikt potem nie pamiętał — wskazany zdradza jedną rzecz albo bierze łyka.                                   | usunięta z gry (filtr) |
| group_vote_hot_r056              | Typujcie osobę, która zdradziła kiedyś partnera i nigdy się nie przyznała — wskazany odpowiada szczerze albo bierze podwójnego łyka.                           | usunięta z gry (filtr) |
| group_vote_hot_r062              | Wskażcie osobę, która ma najdłuższą listę miejsc, gdzie marzy o seksie — wytypowany zdradza jedno albo bierze łyka.                                            | usunięta z gry (filtr) |
| group_vote_hot_r068              | Typujcie osobę, która zgodziłaby się tu rozebrać do bielizny za podwójnego shota — wskazany decyduje, czy to zrobić.                                           | usunięta z gry (filtr) |
| group_vote_hot_r071              | Głosowanie: kto tu uprawiałby seks codziennie, gdyby tylko miał z kim? Wytypowany odpowiada szczerze albo bierze łyka.                                         | usunięta z gry (filtr) |
| group_vote_hot_r078              | Głosowanie: kto tu nigdy nie odmówiłby seksu po kłótni? Wytypowany odpowiada szczerze albo bierze łyka.                                                        | usunięta z gry (filtr) |
| hot_contact_group_r032           | Wybierz osobę i daj jej wybór: liże Ci sól z dłoni jak do tequili albo zdejmuje Ci zębami coś, co masz na nadgarstku.                                          | usunięta z gry (filtr) |
| hot_contact_group_r067           | Weź łyk swojego drinka i podaj go wybranej osobie prosto z ust do ust, jeśli oboje tego chcecie.                                                               | usunięta z gry (filtr) |
| hot_questions_group_r005         | Flirt na trzeźwo czy flirt po dwóch drinkach — kiedy jesteś groźniejszy?                                                                                       | usunięta z gry (filtr) |
| no_touch_hot_group_r005          | Wybierz osobę, z którą po pijaku miałbyś najgroźniejszą chemię, i powiedz w jednym zdaniu, dlaczego to byłby zły pomysł.                                       | usunięta z gry (filtr) |
| no_touch_hot_group_r031          | Zamów u wybranej osoby drinka wyłącznie spojrzeniem i mimiką, bez jednego słowa, aż zgadnie, czego chcesz.                                                     | usunięta z gry (filtr) |
| no_touch_hot_group_r080          | Wybierz osobę, z którą zostałbyś na ostatniego drinka po wyjściu wszystkich, i powiedz, czego naprawdę dotyczyłaby ta ostatnia rozmowa.                        | usunięta z gry (filtr) |
| party_drama_r060                 | Jaką wiadomość typu 'tęsknię' wysłałeś po pijaku osobie, która już dawno nie powinna była tego dostać?                                                         | usunięta z gry (filtr) |
| party_improv_r001                | Wciel się w samozwańczego króla tego melanżu i przez minutę wygłaszaj orędzie do poddanych — wymieniaj zasady, których wszyscy muszą od dziś przestrzegać.     | usunięta z gry (filtr) |
| party_improv_r003                | Sprzedaj grupie kaca jak luksusowy pakiet spa: nazwa, cena, co wchodzi w zestaw i dlaczego każdy powinien go mieć.                                             | usunięta z gry (filtr) |
| party_improv_r008                | Zagraj swoje pijane alter ego o 3 nad ranem, które właśnie postanowiło napisać do kogoś wiadomość — czytaj ją na głos, redagując w locie.                      | usunięta z gry (filtr) |
| party_improv_r010                | Zostań trenerem motywacyjnym i przez minutę pompuj grupę przed „najtrudniejszym wyzwaniem życia”, czyli pójściem po następną kolejkę.                          | usunięta z gry (filtr) |
| party_improv_r013                | Zagraj komentatora sportowego relacjonującego na żywo, jak ktoś z grupy próbuje otworzyć butelkę bez otwieracza.                                               | usunięta z gry (filtr) |
| party_improv_r017                | Zostań sommelierem i z pełną powagą opisz „bukiet, nuty i posmak” napoju, który właśnie trzymasz w ręce.                                                       | usunięta z gry (filtr) |
| party_improv_r020                | Zagraj instruktora jogi prowadzącego grupę przez „poranne pozdrowienie kaca” — wymyślaj nazwy pozycji na bieżąco.                                              | usunięta z gry (filtr) |
| party_improv_r022                | Wygłoś toast tak patetyczny, jakbyś żegnał przyjaciela odlatującego na Marsa, ale dotyczy on ostatniej butelki w lodówce.                                      | usunięta z gry (filtr) |
| party_improv_r027                | Wciel się w nawigację GPS prowadzącą pijanego kierowcę… do lodówki, recytując zakręty po drodze.                                                               | usunięta z gry (filtr) |
| party_improv_r033                | Wskaż osobę z grupy, która wcieli się teraz w Ciebie po trzech głębszych — niech odegra Twoje typowe zachowanie z imprezy, a Ty oceń, czy trafiła.             | usunięta z gry (filtr) |
| party_improv_r036                | Zagłosujcie, kto z grupy najbardziej przekonująco zagrałby pijanego polityka na konferencji prasowej — zwycięzca od razu wchodzi w rolę.                       | usunięta z gry (filtr) |
| party_improv_r038                | Zostań tłumaczem na żywo i przekładaj „z pijanego na trzeźwy” dowolne zdanie, które za chwilę powie osoba po Twojej prawej.                                    | usunięta z gry (filtr) |
| party_improv_r046                | Zagraj prowadzącego reality show, który na żywo eliminuje jednego uczestnika tego melanżu — uzasadnij brutalnie, dlaczego to właśnie on odpada.                | usunięta z gry (filtr) |
| party_improv_r060                | Zagraj scenę randki w ciemno, na której okazuje się, że druga osoba to Twój własny kac — graj obie role i ratuj ten wieczór, jak się da.                       | usunięta z gry (filtr) |
| party_improv_r073                | Zagraj scenę, w której negocjujesz sam ze sobą warunki kapitulacji przed pójściem spać — jedna Twoja strona błaga o jeszcze jedną kolejkę, druga o łóżko.      | usunięta z gry (filtr) |
| party_improv_r094                | Wyznaj, jaką scenę odegraną kiedyś przez Ciebie na melanżu chciałbyś najbardziej wymazać z pamięci wszystkich świadków — i opisz, co dokładnie poszło nie tak. | usunięta z gry (filtr) |
| party_karaoke_r041               | Wykonaj hymn klubowy: wstań, podnieś rękę z niewidzialnym drinkiem i poprowadź całą grupę w jednym powtarzanym okrzyku.                                        | usunięta z gry (filtr) |
| party_melanz_hard_r001           | Odegraj siebie po trzech drinkach: pokaż dokładnie ten moment wieczoru, w którym przestajesz być sobą, a zaczynasz być problemem.                              | usunięta z gry (filtr) |
| party_melanz_hard_r006           | Jaki tekst wrzucasz pod wpływem, żeby kogoś poderwać, i ile razy faktycznie zadziałał?                                                                         | usunięta z gry (filtr) |
| party_melanz_hard_r008           | Jaką rzecz robisz po alkoholu, do której na trzeźwo wstydziłbyś się przyznać nawet sam przed sobą?                                                             | usunięta z gry (filtr) |
| party_melanz_hard_r009           | Przez następne dwie kolejki jesteś osobistym hype-manem osoby po lewej: każde jej zdanie kwitujesz tak, jakby właśnie wygrała w totka.                         | usunięta z gry (filtr) |
| party_melanz_hard_r013           | Wybierz osobę i przez minutę bądź jej aniołem stróżem melanżu: gadaj jej do ucha wszystko, czego dziś NIE powinna robić.                                       | usunięta z gry (filtr) |
| party_melanz_hard_r014           | Z kim z obecnych skończyłeś wieczór w sposób, o którym reszta grupy nie ma pojęcia? Możesz spasować, ale wtedy bierzesz kolejkę.                               | usunięta z gry (filtr) |
| party_melanz_hard_r020           | Pokaż swój autorski taneczny ruch, który wyciągasz dopiero po którymś drinku — ten, którego na trzeźwo byś się wyparł.                                         | usunięta z gry (filtr) |
| party_melanz_hard_r022           | Co zrobiłeś po alkoholu, a o czym do dziś myślisz „dobrze, że nikt tego nie nagrał”?                                                                           | usunięta z gry (filtr) |
| party_melanz_hard_r023           | Przez minutę bądź samozwańczym ekspertem od melanżu i z kamiennoą twarzą udzielaj grupie najgorszych możliwych rad na dziś.                                    | usunięta z gry (filtr) |
| party_melanz_hard_r026           | Komu z obecnych raz powiedziałeś po alkoholu coś, co naprawdę myślałeś — i czy na trzeźwo byś to powtórzył?                                                    | usunięta z gry (filtr) |
| party_melanz_hard_r028           | Doskończ scenkę: dzwoni do ciebie ktoś, komu wczoraj coś obiecywałeś po pijaku — odbierz i wybrnij z tego na żywo.                                             | usunięta z gry (filtr) |
| party_melanz_hard_r033           | Jaką tajemnicę wygadałeś kiedyś pod wpływem, mimo że obiecywałeś ją utrzymać — i czy właściciel tajemnicy się dowiedział?                                      | usunięta z gry (filtr) |
| party_melanz_hard_r036           | Wypij swojego kolejnego drinka tak, jak zrobiłbyś to o czwartej nad ranem, kiedy wszelkie maniery dawno cię opuściły — z dźwiękiem, miną i całą resztą.        | usunięta z gry (filtr) |
| party_melanz_hard_r037           | Jaką kombinację alkoholi zmieszałeś kiedyś z czystej głupoty i przysięgałeś nazajutrz, że nigdy więcej — a mimo to powtórzyłeś?                                | usunięta z gry (filtr) |
| party_melanz_hard_r042           | Co najdziwniejszego kupiłeś przez internet po pijaku i jaka była twoja mina, gdy paczka faktycznie przydeszła?                                                 | usunięta z gry (filtr) |
| party_melanz_hard_r043           | Zaśpiewaj na głos fragment piosenki, którą zawsze ryczysz na karaoke po kilku głębszych — z pełnym zaangażowaniem, mimo że nikt cię o to nie prosił.           | usunięta z gry (filtr) |
| party_melanz_hard_r047           | Pokaż grupie, jak wygląda twój prywatny rytuał na kaca następnego dnia — od pierwszego jęku w łóżku po pierwszy łyk czegokolwiek ratunkowego.                  | usunięta z gry (filtr) |
| party_melanz_hard_r048           | Komu obiecywałeś po pijaku, że wpadniesz „na chwilę”, a zostałeś do rana — i czy ta osoba kiedykolwiek ci to wypomniała?                                       | usunięta z gry (filtr) |
| party_melanz_hard_r052           | Odegraj swoją rozmowę z samym sobą w lustrze toalety klubowej, kiedy próbujesz ocenić, czy dasz radę jeszcze jedną kolejkę.                                    | usunięta z gry (filtr) |
| party_melanz_hard_r058           | Jaki jest najgłupszy zakład, który przyjąłeś pod wpływem, i czy go wygrałeś, czy do dziś tego żałujesz?                                                        | usunięta z gry (filtr) |
| party_melanz_hard_r060           | Jakie postanowienie typu „od jutra koniec” podjąłeś z kacem i ile dokładnie wytrwało, zanim się rozsypało?                                                     | usunięta z gry (filtr) |
| party_melanz_hard_r063           | Komu z obecnych albo z przeszłości wyznawałeś dozgonną przyjaźń lub miłość pod wpływem chwili i emocji, których rano już w sobie nie znalazłeś?                | usunięta z gry (filtr) |
| party_melanz_hard_r067           | Jaką jedną rzecz mówisz albo robisz po kilku drinkach, po której wszyscy wokół już wiedzą, że dotarłeś do tego konkretnego etapu wieczoru?                     | usunięta z gry (filtr) |
| party_melanz_hard_r068           | Opowiedz o najdziwniejszej rozmowie telefonicznej, jaką odbyłeś po pijaku, i czy druga strona kiedykolwiek do niej wróciła.                                    | usunięta z gry (filtr) |
| party_melanz_hard_r081           | Jaki jest najbardziej żenujący tekst, którym próbowałeś rozładować sytuację po tym, jak powiedziałeś coś głupiego po pijaku?                                   | usunięta z gry (filtr) |
| party_melanz_hard_r085           | Pokaż swój autorski sposób na przekonanie barmana albo znajomego, że jesteś w pełni trzeźwy, w momencie, gdy z całą pewnością nie jesteś.                      | usunięta z gry (filtr) |
| party_melanz_hard_r086           | Jaką granicę postawiłeś sobie kiedyś na trzeźwo „dzis tylko dwa drinki” i w którym dokładnie momencie wieczoru przestała ona cokolwiek znaczyć?                | usunięta z gry (filtr) |
| party_melanz_hard_r087           | Wskaż osobę, z którą najchetniej prze trwałbyś wspólnego kaca następnego ranka, i tę, której obecność tylko by wszystko pogorszyła — uzasadnij.                | usunięta z gry (filtr) |
| party_melanz_hard_r088           | Jaki jest twój najdłuższy łańcuch „a może jeszcze gdzieś”, który zaczynał się od jednego spokojnego piwa, a kończył tam, gdzie nikt już nie pamiętał początku? | usunięta z gry (filtr) |
| party_melanz_hard_r093           | Pokaż na żywo, jak negocjujesz z barmanem ostatnią kolejkę tuż przed zamknięciem, gdy on chce już zwijać interes, a ty masz inne plany.                        | usunięta z gry (filtr) |
| party_melanz_r002                | Jaka była najgłupsza rzecz, jaką zrobiłeś po alkoholu i broniłeś jej na trzeźwo następnego dnia?                                                               | usunięta z gry (filtr) |
| party_melanz_r005                | Przez minutę bądź samozwańczym królem melanżu — wydawaj rozkazy, mianuj poddanych i ustal jedno absurdalne prawo na resztę imprezy.                            | usunięta z gry (filtr) |
| party_melanz_r006                | Nagraj reklamę kaca jako luksusowego, ekskluzywnego doświadczenia dla koneserów — z głosem lektora.                                                            | usunięta z gry (filtr) |
| party_melanz_r011                | Kto pierwszy zaśnie na tej imprezie? Każdy typuje, a typ przegranego stawia kolejkę.                                                                           | usunięta z gry (filtr) |
| party_melanz_r015                | Opisz najgorszego kaca w swoim życiu tak szczegółowo, żeby wszyscy poczuli go razem z tobą.                                                                    | usunięta z gry (filtr) |
| party_melanz_r026                | Zostań na minutę barmanem tej imprezy i opowiedz każdemu po kolei, jaki drink 'do niego pasuje' — z bezczelnym uzasadnieniem.                                  | usunięta z gry (filtr) |
| party_melanz_r031                | Jaki był twój najgłupszy pomysł na melanżu, który brzmiał genialnie przez dokładnie pięć minut?                                                                | usunięta z gry (filtr) |
| party_melanz_r038                | Wymyśl na poczekaniu nową zasadę picia dla całej grupy i wprowadź ją w życie od tej sekundy — kto ją złamie, ten pije.                                         | usunięta z gry (filtr) |
| party_melanz_r040                | Jakiego jedzenia łakniesz na kacu tak rozpaczliwie, że zamówiłbyś je o czwartej nad ranem za potrójną cenę?                                                    | usunięta z gry (filtr) |
| party_melanz_r041                | Odegraj swoją drogę z łazienki z powrotem do stołu po piątej kolejce — z całą walką o równowagę i godność, którą i tak przegrasz.                              | usunięta z gry (filtr) |
| party_melanz_r042                | Kto z grupy zawsze ogłasza 'ja już nie piję', a piętnaście minut później nalewa sobie sam? Wszyscy wskazują naraz.                                             | usunięta z gry (filtr) |
| party_melanz_r043                | Komu z obecnych wyznałeś coś po pijaku, czego na trzeźwo nigdy byś nie powiedział — i czy nadal jest aktualne?                                                 | usunięta z gry (filtr) |
| party_melanz_r044                | Zaśpiewaj refren piosenki, którą zawsze ryczysz na full po kilku głębszych — na całe gardło, tu i teraz, bez podkładu.                                         | usunięta z gry (filtr) |
| party_melanz_r045                | Dokończ: 'Najgorszy pomysł na drinka, jaki sam sobie zmieszałem, to…' — i wyznaj, czy go wypiłeś do końca.                                                     | usunięta z gry (filtr) |
| party_melanz_r046                | Wciel się na minutę w osobę z grupy, która jest najbardziej pijana w trakcie typowej imprezy — z manierą, tekstami i chwianiem włącznie.                       | usunięta z gry (filtr) |
| party_melanz_r047                | Kto z grupy najszybciej zmienia się z cichej osoby w gwiazdę parkietu po trzech drinkach? Typujemy palcami.                                                    | usunięta z gry (filtr) |
| party_melanz_r049                | Jaki napój wmawiasz sobie, że 'prawie cię nie bierze', a potem to właśnie on cię wykańcza?                                                                     | usunięta z gry (filtr) |
| party_melanz_r054                | Jaka czynność staje się dla ciebie nagle absurdalnie trudna po kilku drinkach, choć na trzeźwo robisz ją bez myślenia?                                         | usunięta z gry (filtr) |
| party_melanz_r055                | Opowiedz o najodważniejszym tekście podrywu, jaki rzuciłeś po alkoholu — i jak skończył.                                                                       | usunięta z gry (filtr) |
| party_melanz_r056                | Zorganizuj błyskawiczny konkurs na najlepszy okrzyk przed wypiciem — pokaż swój, a grupa decyduje, czy zasługuje na powtarzanie przez resztę nocy.             | usunięta z gry (filtr) |
| party_melanz_r058                | Kto z grupy po alkoholu robi się najbardziej wylewny i przytula wszystkich z rzędu? Wskazujemy naraz.                                                          | usunięta z gry (filtr) |
| party_melanz_r059                | Dokończ: 'Wiem, że przegiąłem z piciem, w momencie gdy zacząłem…'                                                                                              | usunięta z gry (filtr) |
| party_melanz_r061                | Kto z grupy następnego ranka pierwszy napisze 'nigdy więcej nie piję' i złamie tę obietnicę w ten sam weekend? Typujemy.                                       | usunięta z gry (filtr) |
| party_melanz_r062                | Wybierz osobę, z którą poszedłbyś po dokładkę alkoholu o trzeciej w nocy do jedynego otwartego sklepu w okolicy — i wyjaśnij, czemu akurat ona.                | usunięta z gry (filtr) |
| party_melanz_r064                | Z którym z obecnych łatwiej ci się rozkręcić i otworzyć po kilku drinkach, niż na trzeźwo, i dlaczego tak myślisz?                                             | usunięta z gry (filtr) |
| party_melanz_r066                | Jaki jest twój patent na przetrwanie kaca, który polecasz wszystkim, choć sam nie masz pewności, czy w ogóle działa?                                           | usunięta z gry (filtr) |
| party_melanz_r073                | Odegraj cały łuk jednego drinka za dużo — od pewności siebie, przez nagłą szczerość, aż po moment, w którym pokój zaczyna delikatnie wirować.                  | usunięta z gry (filtr) |
| party_melanz_r074                | Jakie zdanie wypowiedziane na imprezie sprawia, że od razu wiesz, iż ktoś przesadził z piciem?                                                                 | usunięta z gry (filtr) |
| party_melanz_r075                | Kto z grupy po alkoholu nagle staje się życiowym filozofem i wygłasza mądrości, których rano nikt nie umie powtórzyć? Wskazujemy razem.                        | usunięta z gry (filtr) |
| party_melanz_r081                | Co najodważniejszego zrobiłeś na imprezie wyłącznie dlatego, że alkohol kazał ci uwierzyć, iż to świetny pomysł?                                               | usunięta z gry (filtr) |
| party_melanz_r084                | Dokończ: 'Najgłupsza rzecz, jaką kupiłem przez internet po pijaku, to…' — i czy nadal ją masz.                                                                 | usunięta z gry (filtr) |
| party_melanz_r085                | Wymyśl i zaprezentuj grupie nowy toast firmowy tego wieczoru, który od teraz wszyscy muszą wykrzykiwać przy każdej kolejce.                                    | usunięta z gry (filtr) |
| party_melanz_r087                | Wciel się w trzeźwego znajomego, który odbiera wasze pijane telefony, i odegraj jego coraz bardziej zrezygnowaną minę przy trzecim z rzędu.                    | usunięta z gry (filtr) |
| party_no_filter_r026             | Powiedz, czyją obecność tu dziś zniósłbyś gorzej, gdyby zabrakło alkoholu.                                                                                     | usunięta z gry (filtr) |
| party_no_filter_r061             | Czego się napiłeś, wziąłeś albo zrobiłeś, żeby się odważyć na coś, czego na trzeźwo byś nie tknął?                                                             | usunięta z gry (filtr) |
| party_no_filter_r067             | Jaki sekret rodzinny znasz, a którego nawet po pijaku nie odważyłeś się tu wygadać — i czemu właśnie ten?                                                      | usunięta z gry (filtr) |
| party_roast_r012                 | Odegraj, jak osoba z prawej zachowuje się po trzecim drinku — z całą przesadą, na jaką Cię stać.                                                               | usunięta z gry (filtr) |
| party_roast_r055                 | Głosowanie: kto z grupy robi najwięcej szumu przy zamawianiu kawy, a pije ją potem zimną przez godzinę?                                                        | usunięta z gry (filtr) |
| party_secrets_r002               | Wymień rzecz, którą zrobiłeś na imprezie i zwaliłeś na alkohol, choć i tak byś to zrobił.                                                                      | usunięta z gry (filtr) |
| party_secrets_r005               | Jaki sekret usłyszałeś na melanżu i obiecałeś nikomu nie mówić — a teraz możesz, byle bez nazwiska?                                                            | usunięta z gry (filtr) |
| party_secrets_r008               | Komu wyznałeś coś szczerze i ważnego po alkoholu, a na trzeźwo nigdy byś tego nie powiedział?                                                                  | usunięta z gry (filtr) |
| party_secrets_r016               | Opowiedz o najdroższej rzeczy, jaką zniszczyłeś po pijaku — i czy ktoś się w ogóle dowiedział.                                                                 | usunięta z gry (filtr) |
| party_secrets_r020               | Opowiedz o jedzeniu po pijaku, którego się najbardziej wstydzisz — łącznie z tym, skąd je wziąłeś.                                                             | usunięta z gry (filtr) |
| party_secrets_r022               | Dokończ szczerze: najgłupsza rzecz, na jaką dałem się namówić po trzecim drinku, to…                                                                           | usunięta z gry (filtr) |
| party_secrets_r024               | Opowiedz o pijackiej bójce, awanturze albo dramie, którą sam zacząłeś i potem żałowałeś.                                                                       | usunięta z gry (filtr) |
| party_secrets_r026               | Komu kiedyś postawiłeś drinki na sporą kasę tylko po to, żeby wreszcie cię zauważył?                                                                           | usunięta z gry (filtr) |
| party_secrets_r027               | Czyje imię wykrzyczałeś po pijaku, choć ta osoba w ogóle nie powinna była się wtedy pojawić w twojej głowie?                                                   | usunięta z gry (filtr) |
| party_secrets_r030               | Komu obiecałeś po alkoholu coś wielkiego, a na trzeźwo modliłeś się, żeby zapomniał, że to słyszał?                                                            | usunięta z gry (filtr) |
| party_secrets_r032               | Co opublikowałeś po pijaku w sieci i kasowałeś rano w panice, licząc, że nikt nie zdążył zobaczyć?                                                             | usunięta z gry (filtr) |
| party_secrets_r036               | Komu z grupy ufasz najmniej z tym, co robi, gdy wszyscy są już mocno wstawieni?                                                                                | usunięta z gry (filtr) |
| party_secrets_r038               | Komu wysłałeś po pijaku zdjęcie, którego na trzeźwo nigdy w życiu byś nie wysłał?                                                                              | usunięta z gry (filtr) |
| party_secrets_r040               | Co naprawdę myślałeś o partnerze albo partnerce kogoś z grupy, gdy alkohol prawie wypchnął ci to z ust?                                                        | usunięta z gry (filtr) |
| party_secrets_r041               | Kiedy ostatnio udawałeś bardziej pijanego, niż byłeś, żeby uniknąć rozmowy albo czyjegoś łóżka?                                                                | usunięta z gry (filtr) |
| party_secrets_r042               | Co zrobiłeś po pijaku w czyjejś łazience, o czym do dziś nikt z gospodarzy nie ma pojęcia?                                                                     | usunięta z gry (filtr) |
| party_secrets_r044               | Jaką wiadomość po pijaku wysłałeś do szefa, klienta albo kogoś z pracy, kogo nigdy nie powinieneś był pisać o tej godzinie?                                    | usunięta z gry (filtr) |
| party_secrets_r047               | Co straciłeś na imprezie i wymyśliłeś bzdurną historię, zamiast przyznać, że po prostu zgubiłeś to po pijaku?                                                  | usunięta z gry (filtr) |
| party_secrets_r052               | Jaką obietnicę, że już nigdy więcej tyle nie wypijesz, złamałeś najszybciej w życiu?                                                                           | usunięta z gry (filtr) |
| party_secrets_r060               | Co naprawdę myślisz o tym, jak ktoś z grupy zachowuje się po alkoholu, a nigdy nie odważyłeś się tego powiedzieć?                                              | usunięta z gry (filtr) |
| party_secrets_r072               | Kto z nas najbardziej kłamie o tym, ile wypił i jak bardzo nad sobą panuje? Pokażcie palcem jednocześnie.                                                      | usunięta z gry (filtr) |
| party_secrets_r073               | Kto z grupy najszybciej wygaduje cudze sekrety, gdy tylko wleje w niego kilka drinków? Głosujcie na raz.                                                       | usunięta z gry (filtr) |
| party_secrets_r082               | Wskaż osobę, której zachowanie po alkoholu najbardziej cię kiedyś zaskoczyło, i opowiedz, co dokładnie zobaczyłeś.                                             | usunięta z gry (filtr) |
| party_secrets_r087               | Zadzwoń lub napisz teraz do kogoś i przyznaj się do drobnego przypału, który ukrywałeś — albo wypij.                                                           | usunięta z gry (filtr) |
| party_secrets_r089               | Wygłoś dramatyczną przemowę obrończą za najgłupszą decyzję, jaką podjąłeś po pijaku.                                                                           | usunięta z gry (filtr) |
| party_secrets_r091               | Pokaż na sobie swój najbardziej żenujący imprezowy taniec, który normalnie odpalasz dopiero po kilku głębszych.                                                | usunięta z gry (filtr) |
| party_secrets_r094               | Zadzwoń teraz do kogoś, kto był z tobą na ostatniej mocnej imprezie, i poproś o jedną historię o sobie, której sam nie pamiętasz — albo wypij.                 | usunięta z gry (filtr) |
| teen_creative_r019               | Jesteś komentatorem sportowym — zrelacjonuj na żywo i z pełnym przejęciem, jak osoba obok sięga po szklankę i robi łyk.                                        | usunięta z gry (filtr) |
| teen_performance_r033            | Wciel się w narratora filmu przyrodniczego i ściszonym głosem opisuj, jak osoba z grupy sięga po napój w swoim naturalnym środowisku.                          | usunięta z gry (filtr) |

### 1a. Poprawka po uwagach Reviewera: karty o upojeniu (52 karty)

Reviewer wskazał karty, które po pierwszym filtrze pokazywały upojenie jako zabawę („trzeźwy”, „nietrzeźwy”, „zalany”, „drink in hand”). Filtr zna teraz te słowa (PL: trzeźw*, zalan*, upi*, zakrapian*, nawalon/naprut/schlan; EN: sober, drink in hand, heavy night, round's on me, more gone than, messed-up state, woke up after a party, don't remember a thing), a karty, które mówią o upojeniu tylko kontekstem (luki w pamięci, kac, „jeszcze jedna”, „świat wiruje”), są na liście `BLOCKED_CARD_IDS`. Przejrzałem wszystkie 5322 karty paczki version 7 szerokim wyszukiwaniem słów o alkoholu, upojeniu i ich skutkach oraz ręcznie całe kategorie party_melanz i party_melanz_hard.

Nowy wynik na paczce version 7: przed 5322 kart, po 5131, usunięte 191 (139 z pierwszej wersji + 52 poniżej).

Dodatkowo usunięte według kategorii: party_melanz_hard 21, party_melanz 11, party_secrets 9, party_improv 5, party_karaoke 2, classic_vote 1, consent_play_group 1, hot_questions_group 1, party_drama 1.

| cardId                   | przed (PL)                                                                                                                                                           | po                     |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| classic_vote_r051        | Która osoba w grupie najczęściej mówi "ja stawiam" i potem dyskretnie liczy, kto jest jej winien?                                                                    | usunięta z gry (filtr) |
| consent_play_group_r032  | Powiedz wprost, czego chcesz dziś dotknąć u jednej z osób w tym pokoju — a potem przyznaj, czy odważyłbyś się o to poprosić na trzeźwo.                              | usunięta z gry (filtr) |
| hot_questions_group_r023 | Pierwsza rzecz, na którą zwracasz uwagę u kogoś nago — i ta, do której nigdy się nie przyznasz na trzeźwo?                                                           | usunięta z gry (filtr) |
| party_drama_r079         | Typujcie, kto z grupy potrafiłby pocałować kogoś na imprezie, a rano przekonywać wszystkich, że nic nie pamięta.                                                     | usunięta z gry (filtr) |
| party_improv_r005        | Jesteś trzeźwym przyjacielem, który odbiera kogoś z imprezy o 5 rano — zagraj tę scenę solo, łącznie z monologiem w drodze do domu.                                  | usunięta z gry (filtr) |
| party_improv_r024        | Wcielcie się z osobą po lewej w dwie osoby, które rano nie pamiętają, skąd się znają, i na siłę udają, że wszystko jest oczywiste.                                   | usunięta z gry (filtr) |
| party_improv_r050        | Zagraj instruktażowy film, jak prawidłowo udawać trzeźwego przed rodzicami — pokaż krok po kroku każdą technikę na sobie.                                            | usunięta z gry (filtr) |
| party_improv_r052        | Odegraj scenę porannego telefonu od osoby, z którą wczoraj wymieniłeś numery, ale kompletnie nie pamiętasz, kto to jest — blefuj, aż się wyda.                       | usunięta z gry (filtr) |
| party_improv_r091        | Zagłosujcie, kto z grupy najbardziej przekonująco udałby trzeźwego na porannej rozmowie o pracę — zwycięzca ma 30 sekund, żeby udowodnić wybór.                      | usunięta z gry (filtr) |
| party_karaoke_r009       | Zanuć hymn Polski, ale w rytmie reggae, kiwając się jak na plaży.                                                                                                    | usunięta z gry (filtr) |
| party_karaoke_r073       | Wyznaj, którą piosenkę znasz słowo w słowo, choć nigdy nie przyznałbyś się do tego trzeźwy.                                                                          | usunięta z gry (filtr) |
| party_melanz_hard_r012   | Odegraj rekonstrukcję momentu, w którym ostatnio powiedziałeś „obiecuję, że to już ostatni” — łącznie z tym, co było potem.                                          | usunięta z gry (filtr) |
| party_melanz_hard_r018   | Opowiedz o nocy, której fragment do dziś masz wyłącznie z relacji świadków, bo sam nic nie pamiętasz.                                                                | usunięta z gry (filtr) |
| party_melanz_hard_r029   | Wskazujemy jednocześnie osobę, która prędzej zgubi telefon, klucze i godność, niż przyzna, że pora do domu.                                                          | usunięta z gry (filtr) |
| party_melanz_hard_r030   | Opisz najgorszy poranek po, jaki pamiętasz — gdzie się obudziłeś, w czym i z jakim pierwszym pytaniem w głowie.                                                      | usunięta z gry (filtr) |
| party_melanz_hard_r038   | Na trzy wskazujemy osobę, która dziś jako pierwsza powie „ja stawiam” i zostanie z tym rachunkiem zupełnie sama.                                                     | usunięta z gry (filtr) |
| party_melanz_hard_r039   | Opowiedz, jak wyglądała twoja ostatnia podróż taksówką do domu nad ranem — i czy kierowca zasłużył na napiwek, czy na medal za cierpliwość.                          | usunięta z gry (filtr) |
| party_melanz_hard_r040   | Odegraj scenę zamawiania kebaba o trzeciej w nocy: od momentu, gdy nie możesz zdecydować, po chwilę, gdy próbujesz wytłumaczyć panu, że jesteś trzeźwy.              | usunięta z gry (filtr) |
| party_melanz_hard_r046   | Opisz najbardziej kreatywne miejsce, w którym kiedykolwiek obudziłeś się po imprezie, nie pamiętając, jak tam dotarłeś.                                              | usunięta z gry (filtr) |
| party_melanz_hard_r049   | Wciel się na minutę w tę osobę z każdej ekipy, która na koniec nocy chce „jeszcze gdzieś iść”, gdy reszta ledwo stoi — przekonuj grupę z pełnym przekonaniem.        | usunięta z gry (filtr) |
| party_melanz_hard_r050   | Jaki masz osobisty próg, po przekroczeniu którego z całą pewnością wiesz, że jutro będzie bolało — i czy kiedykolwiek się przy nim zatrzymałeś?                      | usunięta z gry (filtr) |
| party_melanz_hard_r053   | Jaki gatunek imprezowicza z ciebie wychodzi po przekroczeniu pewnej granicy: filozof, płaczek, wojownik czy ten, co śpi w kącie? Opowiedz konkretny przykład.        | usunięta z gry (filtr) |
| party_melanz_hard_r054   | Pokaż na żywo, jak tłumaczysz znajomemu skiomplikowaną teorię o życiu o piątej nad ranem — z pełnym przekonaniem, że właśnie odkryłeś sens wszechświata.             | usunięta z gry (filtr) |
| party_melanz_hard_r055   | Opowiedz o przypadkowej osobie z imprezy, z którą przegadałeś pół nocy jak z najlepszym przyjacielem, a której imienia rano nie potrafiłeś sobie przypomnieć.        | usunięta z gry (filtr) |
| party_melanz_hard_r064   | Opowiedz o najdroższej rundzie, jaką kiedykolwiek postawiłeś z fantazji, i czy ktoś w ogóle docenił ten gest, czy wszystko poszło w niepamięć.                       | usunięta z gry (filtr) |
| party_melanz_hard_r066   | Wciel się w siebie próbującego zachować powagę podczas rozmowy z kimś, na kim ci zależy, w momencie, gdy świat lekko wiruje — pokaż tę walkę o godność.              | usunięta z gry (filtr) |
| party_melanz_hard_r070   | Odegraj scenę porannego odnajdywania własnych rzeczy po imprezie: telefon, klucze, jedna noga buta i resztki godności rozsiane po mieszkaniu.                        | usunięta z gry (filtr) |
| party_melanz_hard_r080   | Pokaż w jednej krótkiej scenie, jak wygląda twoje przejście od „jeszcze tylko jeden” do „dobra, ostatni, serio”, które oboje wiecie, że nie jest ostatni.            | usunięta z gry (filtr) |
| party_melanz_hard_r083   | Opowiedz o sytuacji, w której to ty byłeś tym, kto musiał ogarniać kogoś bardziej zalanego od siebie — i czy żałowałeś, że w ogóle się tego podjąłeś.                | usunięta z gry (filtr) |
| party_melanz_hard_r089   | Opowiedz o najgorszym połączeniu jedzenia, jakie pochłonąłeś po nocy, kierując się wyłącznie głodem, a nie zdrowym rozsądkiem.                                       | usunięta z gry (filtr) |
| party_melanz_hard_r091   | Odegraj rozmowę telefoniczną z bliskim, w której z całych sił udajesz, że wszystko jest pod kontrolą, choć tło i twój stan mówią coś zupełnie innego.                | usunięta z gry (filtr) |
| party_melanz_hard_r092   | Komu z obecnych zrobiłeś kiedyś na imprezie coś, za co nigdy formalnie nie przeprosiłeś, bo łatwiej było udawać, że żadne z was tego nie pamięta?                    | usunięta z gry (filtr) |
| party_melanz_r016        | Odegraj scenkę dzwonienia po taksówkę o czwartej nad ranem, kiedy nie pamiętasz, gdzie jesteś ani jak się nazywa ulica.                                              | usunięta z gry (filtr) |
| party_melanz_r024        | Pokaż minę, jaką robisz, gdy ktoś o świcie proponuje 'jeszcze jedną i kończymy' — i zagraj cały moment kapitulacji.                                                  | usunięta z gry (filtr) |
| party_melanz_r025        | Kto z grupy następnego dnia napisze najdłuższą wiadomość z przeprosinami za rzeczy, których nikt nawet nie pamięta?                                                  | usunięta z gry (filtr) |
| party_melanz_r035        | Odegraj rozmowę telefoniczną z mamą o dziewiątej rano, gdy jeszcze nie dotarłeś do domu — postaraj się brzmieć trzeźwo i godnie.                                     | usunięta z gry (filtr) |
| party_melanz_r036        | Kogo z obecnych musiałeś kiedyś odprowadzić do domu i jak bardzo było to widowiskowe?                                                                                | usunięta z gry (filtr) |
| party_melanz_r063        | Odegraj poranne spojrzenie w lustro po naprawdę mocnej nocy — całą gamę emocji od szoku, przez wstyd, po niepokojącą akceptację.                                     | usunięta z gry (filtr) |
| party_melanz_r067        | Odegraj scenkę zamawiania kebaba o czwartej nad ranem, kiedy ledwo składasz zdanie, a bardzo zależy ci, żeby wszystko było idealnie.                                 | usunięta z gry (filtr) |
| party_melanz_r068        | Opowiedz o najbardziej żenującym sposobie, w jaki ktoś przyłapał cię w mocno nietrzeźwym stanie.                                                                     | usunięta z gry (filtr) |
| party_melanz_r071        | Po której imprezie obudziłeś się w miejscu, którego się zupełnie nie spodziewałeś, i jak wybrnąłeś?                                                                  | usunięta z gry (filtr) |
| party_melanz_r072        | Wybierz osobę, której pozwoliłbyś przeczytać twoją historię wiadomości z ostatniej mocno zakrapianej nocy — i powiedz, czego najbardziej się boisz, że tam znajdzie. | usunięta z gry (filtr) |
| party_melanz_r078        | Odegraj scenkę, w której o świcie przekonujesz samego siebie w lustrze, że dasz radę pójść jutro do pracy — i przegrywasz tę kłótnię.                                | usunięta z gry (filtr) |
| party_secrets_r003       | Co ostatnio zwróciłeś na czyjejś imprezie i gdzie dokładnie to wylądowało?                                                                                           | usunięta z gry (filtr) |
| party_secrets_r004       | Opowiedz o nocy, której fragmentu do dziś nie pamiętasz, i co ludzie Ci potem o niej powiedzieli.                                                                    | usunięta z gry (filtr) |
| party_secrets_r007       | Gdzie obudziłeś się po imprezie, kompletnie nie wiedząc, jak się tam znalazłeś?                                                                                      | usunięta z gry (filtr) |
| party_secrets_r033       | Do kogo wśród nas czułeś kiedyś po imprezie coś, czego nigdy nie przyznałeś tej osobie na trzeźwo?                                                                   | usunięta z gry (filtr) |
| party_secrets_r048       | Komu fałszywie przysięgałeś, że nic nie pamiętasz z tamtej nocy, choć pamiętasz każdą sekundę?                                                                       | usunięta z gry (filtr) |
| party_secrets_r054       | Co odwaliłeś jako rzekomo trzeźwy kierowca albo opiekun grupy, choć sam ledwo trzymałeś się na nogach?                                                               | usunięta z gry (filtr) |
| party_secrets_r062       | Jaki najgorszy stan zataiłeś przed rodziną albo współlokatorem, wślizgując się do domu nad ranem?                                                                    | usunięta z gry (filtr) |
| party_secrets_r068       | Kogo musiałeś kiedyś nad ranem odwozić, czyścić albo pilnować i do dziś masz mu to za złe, choć nigdy nie powiedziałeś?                                              | usunięta z gry (filtr) |
| party_secrets_r092       | Wciel się w siebie z imprezy, gdy próbujesz wyglądać na zupełnie trzeźwego przed kimś, przed kim absolutnie nie chciałeś się skompromitować.                         | usunięta z gry (filtr) |

## 2. Nazwy kategorii z paczki (podmieniane w aplikacji)

| kategoria               | przed                             | po                                  |
| ----------------------- | --------------------------------- | ----------------------------------- |
| party_melanz            | Melanż / „Melanż — 18+”           | Impreza / „Impreza — 18+”           |
| party_melanz_hard       | Melanż hard / „Melanż hard — 18+” | Impreza hard / „Impreza hard — 18+” |
| tryb party (modeGroups) | Melanż / Impreza                  | Impreza                             |

## 3. Teksty w aplikacji (`src/game/main-categories.ts`)

| pole                | przed                                                   | po                                              |
| ------------------- | ------------------------------------------------------- | ----------------------------------------------- |
| party.namePl        | Melanż / Impreza                                        | Impreza                                         |
| party.descriptionPl | Imprezowy chaos dla dorosłych: melanż, przypały, dramy… | Imprezowy chaos dla dorosłych: przypały, dramy… |
| party.descriptionEn | Adult party chaos: boozy nights, cringe stories…        | Adult party chaos: late nights, cringe stories… |
| teen.tagline        | Nastoletnia ekipa, bez alkoholu                         | Nastoletnia ekipa, bezpieczne treści            |
| teen.description    | …Bezpieczne treści, zero alkoholu i podtekstów.         | …Bezpieczne treści, bez podtekstów.             |
| teen.taglineEn      | Teen crew, alcohol-free                                 | Teen crew, safe content                         |
| teen.descriptionEn  | …Safe content, no alcohol or innuendo.                  | …Safe content, no innuendo.                     |

## 4. Grafika kategorii

| plik                                             | przed                                         | po                                                                        |
| ------------------------------------------------ | --------------------------------------------- | ------------------------------------------------------------------------- |
| assets/categories/18-party.jpg                   | kieliszki z koktajlami w dłoniach, kula disco | kula disco, konfetti i światła, bez napojów i szkła                       |
| scripts/gen-category-images.sh (prompt 18-party) | neon cocktail glasses                         | giant mirror disco ball, neon confetti… no drinks, no glasses, no bottles |

## 5. Metadane sklepu

| plik / pole                                  | przed                                                                | po                                                            |
| -------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------- |
| store.config.json description                | …na Twoją domówkę, melanż czy wieczór…                               | …na Twoją domówkę, imprezę czy wieczór…                       |
| store.config.json description                | Teen — …bez alkoholu i podtekstów.                                   | Teen — …bez podtekstów.                                       |
| store.config.json description                | Melanż / Impreza — imprezowy chaos dla dorosłych.                    | Impreza — imprezowy chaos dla dorosłych.                      |
| store.config.json keywords                   | melanż                                                               | zabawa                                                        |
| store/app-store-connect.md opis PL           | …domówkę, melanż czy wieczór…; Teen …bez alkoholu…; Melanż / Impreza | …domówkę, imprezę czy wieczór…; Teen …bez podtekstów; Impreza |
| store/app-store-connect.md słowa kluczowe PL | melanż                                                               | zabawa                                                        |
| store/app-store-connect.md opis EN           | Teen — …no alcohol or innuendo.                                      | Teen — …no innuendo.                                          |
| store/app-store-connect.md keywords EN       | drinking game                                                        | icebreaker                                                    |

Bez zmian, świadomie: deklaracja wieku „Alkohol, tytoń, narkotyki lub odniesienia: Rzadkie/łagodne” (`alcoholTobaccoOrDrugUseOrReferences: INFREQUENT_OR_MILD`) — to uczciwa deklaracja ratingu, nie zachęta. Zrzuty ekranu w App Store Connect (np. `store/screenshots/02-categories.png`) pokazują nazwę „Melanż / Impreza”; nowe zrzuty wymagają urządzenia lub symulatora. Pliki Google Play (`store/play-store.md`) to osobna sprawa butelka/play-review.

## 6. Jak sprawdzić

```
npm ci
npx vitest run            # w tym src/game/alcohol-filter.test.ts
npx expo export --platform ios
```
