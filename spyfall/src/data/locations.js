const locations = [
  {
    name: 'Laiva',
    roles: ['Kapteeni', 'Perämies', 'Kokki', 'Matkustaja', 'Mekaanikko', 'Merirosvo', 'Salakuljettaja', 'Kalastaja', 'Lääkäri', 'Matruusi'],
  },
  {
    name: 'Koulu',
    roles: ['Opettaja', 'Oppilas', 'Rehtori', 'Vahtimestari', 'Siivooja', 'Ruokalan työntekijä', 'Koulukiusaaja', 'Koulupsykologi', 'Terveydenhoitaja', 'Sijaisopettaja'],
  },
  {
    name: 'Poliisiasema',
    roles: ['Poliisi', 'Komisario', 'Rikostutkija', 'Vanki', 'Todistaja', 'Kirjuri', 'Asianajaja', 'Tiedottaja', 'Koiraohjaaja', 'Informantti'],
  },
  {
    name: 'Sairaala',
    roles: ['Lääkäri', 'Kirurgi', 'Sairaanhoitaja', 'Potilas', 'Nukutuslääkäri', 'Ensihoitaja', 'Mielenterveyslääkäri', 'Siivooja', 'Talkoolainen', 'Harjoittelija'],
  },
  {
    name: 'Lentokenttä',
    roles: ['Lentäjä', 'Lentoemäntä', 'Matkustaja', 'Turvatarkastaja', 'Matkatavarakäsittelijä', 'Lennonjohto', 'Tullivirkailija', 'Myymälätyöntekijä', 'Kuljetusautonkuljettaja', 'Salamatkustaja'],
  },
  {
    name: 'Ravintola',
    roles: ['Keittiömestari', 'Tarjoilija', 'Asiakas', 'Ravintoloitsija', 'Viinimestari', 'Tiskari', 'Apulaiskokki', 'Ruokakriitikko', 'Ilmaislounastaja', 'Wolt kuski'],
  },
  {
    name: 'Kasino',
    roles: ['Kortinjakaja', 'Pelaaja', 'Vartija', 'Baarimikko', 'Kasinon johtaja', 'Huijari', 'VIP-asiakas', 'Rahanlaskija', 'Kameravalvoja', 'Rikollinen'],
  },
  {
    name: 'Hotelli',
    roles: ['Vastaanottovirkailija', 'Hotellinjohtaja', 'Siivooja', 'Asiakas', 'Ovimies', 'Kokki', 'Huonepalvelu', 'Hääpari', 'Liikematkalainen', 'Yövuoron vartija'],
  },
  {
    name: 'Pankki',
    roles: ['Pankkivirkailija', 'Johtaja', 'Asiakas', 'Vartija', 'Analyytikko', 'Ryöstäjä', 'Panttivanki', 'Lainanottaja', 'Rahankuljettaja', 'Tarkastaja'],
  },
  {
    name: 'Vankila',
    roles: ['Vanki', 'Vartija', 'Vankilanjohtaja', 'Pappi', 'Lääkäri', 'Asianajaja', 'Rikollispomo', 'Uusi tulokas', 'Tutkintavanki', 'Vapautuva vanki'],
  },
  {
    name: 'Armeijan tukikohta',
    roles: ['Sotilas', 'Kenraali', 'Luutnantti', 'Tiedustelija', 'Lääkintämies', 'Kokki', 'Insinööri', 'Tarkka-ampuja', 'Räjähteiden asiantuntija', 'Kaksoisagentti'],
  },
  {
    name: 'Avaruusasema',
    roles: ['Astronautti', 'Komentaja', 'Insinööri', 'Tiedemies', 'Lääkäri', 'Robotti', 'Huoltomekaanikko', 'Geologitutkija', 'Viestintävastaava', 'Salamatkustaja'],
  },
  {
    name: 'Sukellusvene',
    roles: ['Kapteeni', 'Perämies', 'Asejärjestelmien hoitaja', 'Mekaanikko', 'Kokki', 'Lääkintämies', 'Tiedustelija', 'Kuuntelija', 'Koneen hoitaja', 'Loukkuun jäänyt'],
  },
  {
    name: 'Sirkus',
    roles: ['Akrobaatti', 'Klovni', 'Taikuri', 'Eläintenhoitaja', 'Kuuluttaja', 'Nuorallatanssija', 'Leijonankesyttäjä', 'Ihmistykki', 'Puvustaja', 'Trapetsitaiteilija'],
  },
  {
    name: 'Pikaruokaravintola',
    roles: ['Kokki', 'Kassatyöntekijä', 'Asiakas', 'Ravintolapäällikkö', 'Siivooja', 'Drive-through asiakas', 'Myöhässä syöjä', 'Vaikea asiakas', 'Iltatyöntekijä', 'Tarjoushakija'],
  },
  {
    name: 'Supermarket',
    roles: ['Kassatyöntekijä', 'Hyllyttäjä', 'Asiakas', 'Vartija', 'Myymäläpäällikkö', 'Siivooja', 'Tavarantoimittaja', 'Näytteenantaja', 'Myymälävaras', 'Tilausten kerääjä'],
  },
  {
    name: 'Yliopisto',
    roles: ['Professori', 'Opiskelija', 'Assistentti', 'Rehtori', 'Väitöskirjatutkija', 'Vaihto-opiskelija', 'Kirjastonhoitaja', 'Hallintovirkailija', 'Ylioppilaskunnan edustaja', 'Keskeyttäjä'],
  },
  {
    name: 'Museo',
    roles: ['Opas', 'Kävijä', 'Vartija', 'Kuraattori', 'Arkeologi', 'Konservaattori', 'Taidevaras', 'Koululaisryhmä', 'Dokumentaristi', 'Lahjoittaja'],
  },
  {
    name: 'Huvipuisto',
    roles: ['Laitteen operaattori', 'Kävijä', 'Maskotti', 'Turvallisuusvastaava', 'Myyjä', 'Siivooja', 'Johtaja', 'Pelkääjä', 'Ensikertalainen', 'Korkeusmittaaja'],
  },
  {
    name: 'Jalkapallostadion',
    roles: ['Pelaaja', 'Valmentaja', 'Tuomari', 'Fani', 'Kioskmyyjä', 'Turvallisuusvirkailija', 'Toimittaja', 'Stadionkuuluttaja', 'Huligaani', 'Maskotti'],
  },
  {
    name: 'Teatteri',
    roles: ['Pääosan esittäjä', 'Ohjaaja', 'Puvustaja', 'Lavastaja', 'Yleisön jäsen', 'Lipunmyyjä', 'Valo- ja äänimies', 'Kuiskaaja', 'Kriitikko', 'Taustanäyttelijä'],
  },
  {
    name: 'Kirjasto',
    roles: ['Kirjastonhoitaja', 'Opiskelija', 'Tutkija', 'Koditon', 'Siivooja', 'Lapsi', 'Myöhästelijä', 'Hiljainen lukija', 'Puhelimessa puhuva', 'Harjoittelija'],
  },
  {
    name: 'Lääkäriasema',
    roles: ['Lääkäri', 'Erikoislääkäri', 'Sairaanhoitaja', 'Potilas', 'Vastaanottovirkailija', 'Apteekkari', 'Kuvitteellinen sairas', 'Teeskentelijä', 'Lääkkeiden myyjä', 'Harjoittelija'],
  },
  {
    name: 'Juna-asema',
    roles: ['Lipuntarkastaja', 'Matkustaja', 'Lipunmyyjä', 'Turvallisuusvirkailija', 'Siivooja', 'Kioskimyyjä', 'Junankuljettaja', 'Myöhästyjä', 'Koditon', 'Taskuvaras'],
  },
  {
    name: 'Tuomioistuin',
    roles: ['Tuomari', 'Syyttäjä', 'Puolustusasianajaja', 'Syytetty', 'Todistaja', 'Valamiehistön jäsen', 'Kirjuri', 'Median edustaja', 'Uhri', 'Väärä todistaja'],
  },
  {
    name: 'Öljynporauslautta',
    roles: ['Porausmestari', 'Insinööri', 'Sukeltaja', 'Kokki', 'Mekaanikko', 'Turvallisuusvastaava', 'Helikopterilentäjä', 'Geologiasiantuntija', 'Ympäristöaktivisti', 'Onnettomuuden todistaja'],
  },
  {
    name: 'Palokunta',
    roles: ['Palomies', 'Päällikkö', 'Ajoneuvonkuljettaja', 'Ensihoitaja', 'Pelastuskoiran ohjaaja', 'Tiedottaja', 'Harjoittelija', 'Palontutkinnansuorittaja', 'Vapaaehtoinen', 'Kaluston huoltaja'],
  },
  {
    name: 'Suurlähetystö',
    roles: ['Suurlähettiläs', 'Diplomaatti', 'Vartija', 'Sihteeri', 'Tulkki', 'Virkailija', 'Tiedusteluagentti', 'Viisuminhakija', 'Vakooja', 'Tiedottaja'],
  },
  {
    name: 'Poliittinen kokous',
    roles: ['Poliitikko', 'Toimittaja', 'Äänestäjä', 'Lobbaaja', 'Turvallisuushenkilö', 'Avustaja', 'Kameraoperaattori', 'Mielenosoittaja', 'Salaliittolainen', 'Tulkki'],
  },
  {
    name: 'Tutkimuslaboratorio',
    roles: ['Tiedemies', 'Tutkija', 'Assistentti', 'Insinööri', 'Johtaja', 'Turvallisuusvastaava', 'Siivooja', 'Koehenkilö', 'Teollisuusvakooja', 'Eläinten hyvinvointitarkastaja'],
  },
  {
    name: 'Spa & kylpylä',
    roles: ['Hieroja', 'Asiakas', 'Johtaja', 'Kauneushoitaja', 'Vastaanottovirkailija', 'Uimavalvoja', 'Personal trainer', 'Rentoutuja', 'Seuralainen', 'Hoidoille allerginen'],
  },
  {
    name: 'Kaivos',
    roles: ['Kaivostyöläinen', 'Insinööri', 'Räjäytysasiantuntija', 'Turvallisuusvastaava', 'Hissinkuljettaja', 'Kokki', 'Geologi', 'Tarkastaja', 'Lakon järjestäjä', 'Loukkaantunut'],
  },
  {
    name: 'Luksusjahti',
    roles: ['Omistaja', 'Kapteeni', 'Kokki', 'Tarjoilija', 'Mekaanikko', 'Turvallisuusvartija', 'Vieras', 'Sukeltajaohjaaja', 'Mustasukkaisuuden kohde', 'Perämies'],
  },
  {
    name: 'Elokuvastudio',
    roles: ['Pääosan näyttelijä', 'Ohjaaja', 'Kuvaaja', 'Maskeeraaja', 'Tuottaja', 'Stuntman', 'Käsikirjoittaja', 'Järjestäjä', 'Ääniteknikko', 'Sivuroolin näyttelijä'],
  },
  {
    name: 'Pikaruokabussi (food truck)',
    roles: ['Kokki', 'Kassanhoitaja', 'Asiakas', 'Omistaja', 'Avustaja', 'Ruokabloggaaja', 'Tavarantoimittaja', 'Terveystarkastaja', 'Kilpaileva-omistaja', 'Jononseisoja'],
  },
  {
    name: 'Kirkko',
    roles: ['Pappi', 'Seurakuntalainen', 'Lukkari', 'Kuorolaulaja', 'Häävieraas', 'Hautajaisten osanottaja', 'Vapaaehtoinen', 'Uskonnosta eroava', 'Konfirmantti', 'Kirkon kriitikko'],
  },
  {
    name: 'Uimahalli',
    roles: ['Kilpauimari', 'Uimavalvoja', 'Uimaopettaja', 'Pukukoppivahti', 'Huoltomies', 'Vesijuoksija', 'Altaan siivooja', 'Hyppääjä', 'Ujostelija', 'Kuntouija'],
  },
  {
    name: 'Jääkiekkohalli',
    roles: ['Pelaaja', 'Valmentaja', 'Tuomari', 'Fani', 'Jäänhoitaja', 'Lääkintämies', 'Kommentaattori', 'Varusteiden huoltaja', 'Pelaajan vanhempi', 'Maskotti'],
  },
  {
    name: 'Pohjoisnapa-asema',
    roles: ['Tutkija', 'Geologi', 'Lääkäri', 'Koira-ajaja', 'Kokki', 'Meteorologi', 'Navigaattori', 'Seikkailija', 'Pelastuspartiolainen', 'Dokumentaristi'],
  },
  {
    name: 'Sukelluskohde',
    roles: ['Sukeltaja', 'Opas', 'Valokuvaaja', 'Biologi', 'Veneen kapteeni', 'Turvallisuussukeltaja', 'Turisti', 'Tiedemies', 'Varustevuokraaja', 'Ensikertalaisukeltaja'],
  },
  {
    name: 'Hammaslääkäri',
    roles: ['Hammaslääkäri', 'Hammashoitaja', 'Potilas', 'Vastaanottovirkailija', 'Erikoishammaslääkäri', 'Harjoittelija', 'Pelkääjä', 'Kipupotilas', 'Myyntiedustaja', 'Odottaja'],
  },
  {
    name: 'Päiväkoti',
    roles: ['Lastentarhanopettaja', 'Lastenhoitaja', 'Lapsi', 'Vanhempi', 'Harjoittelija', 'Kokki', 'Johtaja', 'Kiusaaja', 'Itkijä', 'Siivooja'],
  },
  {
    name: 'Golfkenttä',
    roles: ['Pelaaja', 'Mailakantaja', 'Pro-opettaja', 'Klubin johtaja', 'Nurmikon hoitaja', 'Ravintolan tarjoilija', 'Turisti', 'Huijari', 'Häviäjä', 'Liikemies'],
  },
  {
    name: 'Eläintarha',
    roles: ['Eläintenhoitaja', 'Eläinlääkäri', 'Opas', 'Kävijä', 'Turvallisuusvartija', 'Johtaja', 'Siivooja', 'Karkaavan eläimen jahtaaja', 'Dokumentaristi', 'Aktivisti'],
  },
  {
    name: 'Festivaali',
    roles: ['Esiintyjä', 'Järjestäjä', 'Kävijä', 'Turvallisuusvartija', 'Myyjä', 'Teknikko', 'Toimittaja', 'Huumeidenmyyjä', 'Kadonnut lapsi', 'Sairaudenkohtauksen saaja'],
  },
  {
    name: 'Kummitushotelli',
    roles: ['Yövalvoja', 'Eksyksiin jäänyt asiakas', 'Johtaja', 'Siivooja', 'Parapsykologi', 'Toimittaja', 'Aave', 'Seikkailunhakija', 'Epäuskoinen', 'Henkilö joka näkee liikaa'],
  },
  {
    name: 'Olympialaiset',
    roles: ['Urheilija', 'Valmentaja', 'Tuomari', 'Toimittaja', 'Vapaaehtoinen', 'Turvallisuusvirkailija', 'Fani', 'Dopingkontrolloija', 'Sponsoriedustaja', 'Boikotoija'],
  },
  {
    name: 'Yökerho',
    roles: ['DJ', 'Baarimikko', 'Asiakas', 'Portsari', 'Omistaja', 'Tanssija', 'Siivooja', 'Humaltunut', 'Taskuvaras', 'Peitepoliisi'],
  },
  {
    name: 'Rakennustyömaa',
    roles: ['Rakennustyöläinen', 'Työnjohtaja', 'Arkkitehti', 'Insinööri', 'Nosturinkuljettaja', 'Turvallisuusvastaava', 'Tarkastaja', 'Asfaltinlaskija', 'Hitsaaja', 'Luvaton katsoja'],
  },
  {
    name: 'Satelliittiasema',
    roles: ['Operaattori', 'Insinööri', 'Tiedemies', 'Tiedusteluanalyytikko', 'Turvallisuusvastaava', 'Johtaja', 'Teknikko', 'Salakuuntelija', 'Signaaliasiantuntija', 'Vieraileva tutkija'],
  },
  {
    name: 'Sotalaiva',
    roles: ['Komentaja', 'Perämies', 'Tykkimies', 'Sotilas', 'Viestittäjä', 'Lääkintämies', 'Kokki', 'Konemestari', 'Tiedustelija', 'Karkuri'],
  },
  {
    name: 'Ismon valinta',
    roles: ['Ismo Laitela', 'Seppo Taalasmaa', 'Asiakas', 'Ulla Taalasmaa', 'Rosvo', 'Tale Taalasmaa'],
  },
]

export default locations
