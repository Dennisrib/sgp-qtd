/* SGP_Nomes v1.3 - encontra os nomes dos relatorios do SGP+AR a partir dos componentes (SOMENTE LEITURA).
   Rodar na pagina https://web.sgpar.app/Checklist (logado), pelo favorito "SGP Nomes" ou colando no console (F12).
   Cole os componentes (um por linha). Para cada um ele busca no SGP, compara palavra por palavra
   (os numeros tem que bater) e devolve os relatorios na ULTIMA revisao, com nota e situacao.
   Tabela De-Para: nomes que mudam entre componente e relatorio (ex.: GROU=GRACIM).
   v1.1: aceita o ITEM DA PPU ao lado do componente e so aceita relatorios com a etapa e o codigo
   que o Dicionario de Dados (Anexo III-A UCR, 06/11/2025) permite para aquele item.
   v1.2: codigo no FINAL do componente (ex.: -APC, -PLAT-EL3638) tem que existir no relatorio.
   Se so existe o relatorio sem esse final, fica "AGUARDAR CRIACAO" (nao entra na lista OK).
   v1.3: todo codigo com numero (CAM2, PS2SUL, PAR5, 22001A, EL67, 29...) tem que bater exatamente e na mesma ordem.
   Elaborado por: Dennis Ribeiro */
(function () {
  var VERSAO = '1.3';
  var NOTA_OK = 85, NOTA_MIN = 50;
  var IGNORAR = { DE: 1, DA: 1, DO: 1, DAS: 1, DOS: 1, E: 1 };
  // Dicionario de Dados: ITEM DA PPU -> "etapa|codigo" separados por espaco
  var DIC = {"3.1":"3.1.1.1|RIR 3.1.1.1|RIRSTH 3.1.1.1|RIR_STH 3.1.1.1|US_ME 3.1.1.1|IRIS 3.1.1.1|PMI","3.3.1":"3.3.1.1|DTAND","3.4.1":"3.4.1.1|DCONC","3.4.4":"3.4.4.1|LPCMT","3.4.5":"3.4.6.1|DR","3.4.6":"3.4.7.1|DR","3.4.7":"3.4.8.1|DR","3.4.8":"3.4.9.1|DR","3.4.9":"3.4.10.1|DR","3.4.10":"3.4.11.1|DR","3.4.12":"3.4.13.1|REPORT","3.4.13":"3.4.14.1|REPORT","3.4.14":"3.4.15.1|REPORT","3.4.15":"3.4.16.1|REPORT","3.4.16":"3.4.17.1|LAC","3.4.17":"3.4.18.1|PJSI","3.4.18":"3.4.20.1|BFENT","3.4.19":"3.4.21.1|LAC","3.9.1":"3.9.1.1|DESEM","3.9.2":"3.9.2.1|MTEM","3.9.3":"3.9.3.1|ACCD 3.9.3.1|MTEM 3.9.3.1|TFEM 3.9.3.1|RAEM","3.9.4":"3.9.4.1|PCFEM","4.2.1":"5.1.3.1|IP 5.1.3.1|DR","4.2.2":"5.9.10.1|LCOMP","4.2.3":"5.9.11.1|LSBLE","4.2.4":"5.9.12.1|LSBASE","4.2.5":"5.9.1.1|LSBASE","4.2.6":"5.9.4.1|LREVEST","4.2.7":"5.9.13.1|LREVEST","4.2.8":"5.9.14.1|LREVEST","4.2.9":"5.7.3.1|LARM","4.2.10":"5.6.11.1|LARM","4.2.11":"5.6.12.1|CHUMB","4.2.12":"5.6.18.1|CONC 5.6.18.1|FORM 5.6.18.1|ARM","4.2.13":"5.6.19.1|CONC 5.6.19.1|FORM 5.6.19.1|ARM","4.2.14":"5.6.20.1|CONCPM","4.2.15":"5.6.21.1|GRACIM","4.2.16":"5.9.17.1|GRACIM","4.2.17":"5.2.19.1|LAC","4.2.18":"5.2.20.1|LAC","4.2.19":"5.2.21.1|LAC","4.2.20":"5.2.22.1|LAC","4.2.21":"5.2.26.1|LAC","4.2.22":"5.2.31.1|LPISO","4.2.23":"5.2.32.1|LPISO","4.2.24":"5.2.33.1|LPISO","4.2.25":"5.7.4.1|LPISO","4.2.26":"5.5.16.1|INSPL","4.2.27":"5.5.17.1|INSPL","4.2.28":"5.5.20.1|INSPL","4.2.29":"5.5.21.1|INSPL","4.2.30":"5.5.22.1|INSPL","4.2.31":"5.5.23.1|INSPL","4.2.32":"5.2.37.1|LAC","4.2.33":"5.2.39.1|INSHS","4.2.34":"5.2.41.1|LAC","4.2.35":"5.2.42.1|LAC","4.2.36":"5.2.43.1|EAC","4.2.37":"5.2.44.1|EAC","4.2.38":"5.2.45.1|EAC","4.2.39":"5.2.46.1|EAC","4.2.40":"5.2.47.1|EAC","4.2.41":"5.2.48.1|EAC","4.2.42":"5.2.49.1|EAC","4.2.43":"5.2.51.1|INSHS","4.2.44":"5.2.52.1|INSHS","4.2.45":"5.2.53.1|INSHS","4.2.46":"5.2.54.1|INSHS","4.2.47":"5.2.55.1|INSMET","4.2.48":"5.2.56.1|INSHS","4.2.49":"5.2.57.1|INSMET","4.2.50":"5.2.59.1|INSMET","4.2.51":"5.2.60.1|INSHS","4.2.52":"5.2.61.1|INSHS","4.2.53":"5.2.62.1|INSMET","4.2.54":"5.2.63.1|INSMET","4.2.55":"5.2.64.1|INSHS","4.2.56":"5.2.68.1|INSMOB","4.2.57":"5.2.69.1|INSMOB","4.2.58":"5.2.70.1|INSMOB","4.2.59":"5.2.71.1|INSMOB","4.2.60":"5.2.72.1|INSMOB","4.2.61":"5.2.73.1|INSMOB","4.2.62":"5.2.74.1|INSMOB","4.2.63":"5.2.75.1|INSCOB","4.2.64":"5.2.76.1|INSCOB","4.2.65":"5.2.77.1|INSCOB","4.2.66":"5.2.78.1|INSCOB","4.2.67":"5.2.79.1|INSCOB","4.2.68":"5.9.10.1|LCOMP","4.2.69":"5.6.21.1|GRACIM","4.3.1.1":"6.21.1.1|GRACIM","4.3.6.1":"6.10.1.1|MTEM","4.3.6.2":"6.10.2.1|ACCD 6.10.2.1|MTEM 6.10.2.1|TFEM 6.10.2.1|RAEM","4.3.6.3":"6.10.4.1|RAEM","4.3.6.4":"6.10.5.1|RAEM","5.1.2":"11.2.1.1|MATAPL 11.2.1.1|IS-XXXX.XX-YYYY-955-ZZZ-DDDD 11.2.1.1|CONTROLTUB 11.2.1.1|RIR 11.2.1.1|CTPT 11.2.1.1|RLSUP 11.2.1.1|CTF 11.2.1.1|RLPIN 11.2.1.1|RLISOL","3.11.1":"3.11.1.1|RIR","3.11.2":"3.11.2.1|RIR","3.11.3":"3.11.3.1|RIR","3.11.4":"3.11.4.1|RIR","3.11.5":"3.11.5.1|RIR","3.11.6":"3.11.6.1|RIR","3.11.7":"3.11.14.1|RIR","3.11.8":"3.11.15.1|RIR","3.11.9":"3.11.16.1|RIR","4.3.8.1":"6.17.32.1|RIFMI","4.3.8.2":"6.17.33.1|RIFMI","4.3.8.3":"6.17.34.1|RIFMI 6.17.34.1|RIPSV","4.3.8.4":"6.17.35.1|RAPFI","4.3.8.5":"6.17.36.1|RIMTU","4.3.8.6":"6.17.37.1|RIMII","4.3.8.7":"6.17.38.1|RIMSI","4.3.8.8":"6.17.39.1|RILTCI 6.17.39.1|CTECRI 6.17.39.1|RTCFO","4.3.8.9":"6.17.40.1|RIMJBI","4.3.8.10":"6.17.41.1|RIMITPI","4.3.8.11":"6.17.42.1|RIFMAI","6.5":"7.6.1.1|DB-5290.00-22212-500-xxx-yyyy 7.6.1.1|DB-5290.00-22212-950-xxx-yyyy 7.6.1.1|DB-5290.00-22212-200-xxx-yyyy 7.6.1.1|PMI.SPIE 7.6.1.1|PAR.SPIE 7.6.1.1|RISI.INT.SPIE 7.6.1.1|RISI.EXT.INT.SPIE 7.6.1.1|US_ME.SPIE 7.6.1.1|FLUXOG.SPIE 7.6.1.1|DB 7.6.1.1|DBU 7.6.1.1|TH.SPIE","3.10.1":"3.10.1.1|RIR","3.10.2":"3.10.2.1|RIR","3.10.3":"3.10.3.1|RIR","3.10.4":"3.10.4.1|RIR","4.3.7.1":"6.16.40.1|RIMITP","4.3.7.2":"6.16.41.1|RIMITCJ","4.3.7.3":"6.16.43.1|RIMITDB","4.3.7.4":"6.16.45.1|RIMITB","4.3.7.5":"6.16.46.1|RIMITCB","4.3.7.6":"6.16.47.1|RIMITCF","4.3.7.7":"6.16.48.1|RILITCE","4.3.7.8":"6.16.49.1|RIMITR","4.3.7.9":"6.16.50.1|RIMITT","4.3.7.10":"6.16.52.1|RIMITTS","4.3.7.11":"6.16.53.1|RIMIEE","4.3.7.12":"6.16.54.1|RIMITL","4.3.7.13":"6.16.55.1|RIMIP","4.3.7.14":"6.16.56.1|RIMITM","4.3.7.15":"6.16.59.1|RIMITES","4.3.7.16":"6.16.60.1|RIMSE","4.3.7.17":"6.16.61.1|RIMITTE","4.3.7.18":"6.16.62.1|RIMITBE","4.3.7.19":"6.16.63.1|RIMIMA","3.7.1":"3.7.1.1|RIR","3.7.2":"3.7.2.1|RIR","3.7.3":"3.7.3.1|RIR","3.7.4":"3.7.4.1|RIR","3.7.8":"3.7.8.1|RIR","3.7.9":"3.7.9.1|RUFF","3.7.10":"3.7.10.1|RIR 3.7.10.1|RRII","3.7.11":"3.7.11.1|RIR","3.7.15":"3.7.15.1|RIR","3.7.16":"3.7.16.1|RIR","3.7.17":"3.7.17.1|RIR","3.7.18":"3.7.18.1|RIR","3.7.19":"3.7.19.1|RIR","3.7.20":"3.7.20.1|RIR","3.7.21":"3.7.21.1|RUFF","3.7.22":"3.7.22.1|RIR","3.7.23":"3.7.23.1|RIR","3.7.24":"3.7.24.1|RUFF","3.7.25":"3.7.25.1|RIR 3.7.25.1|RRII","3.7.26":"3.7.26.1|RIR","3.7.27":"3.7.27.1|RIR","3.7.28":"3.7.28.1|RIR","3.7.31":"3.7.31.1|RIR","3.7.32":"3.7.32.1|RIR","3.7.33":"3.7.33.1|RUFF","3.7.34":"3.7.34.1|RIR 3.7.34.1|RRII","3.7.35":"3.7.35.1|RIR","3.7.36":"3.7.36.1|RIR","3.7.40":"3.7.40.1|RIR","3.7.41":"3.7.41.1|RIR","3.7.59":"3.7.59.1|RIR","3.7.60":"3.7.60.1|CTPE 3.7.60.1|RIR","3.7.64":"3.7.64.1|RIR","3.7.65":"3.7.65.1|RUFF","3.7.66":"3.7.66.1|RIR 3.7.66.1|RRII","3.7.67":"3.7.67.1|RIR","3.7.71":"3.7.71.1|RIR","3.7.72":"3.7.72.1|RIR","3.7.75":"3.7.75.1|RIR","3.7.76":"3.7.76.1|RIR","3.7.78":"3.7.78.1|RIR","3.7.79":"3.7.79.1|RIR","3.7.80":"3.7.80.1|RIR","3.7.81":"3.7.81.1|RIR","3.7.82":"3.7.82.1|RIR","3.7.86":"3.7.86.1|RIR","3.7.87":"3.7.87.1|RIR","3.7.91":"3.7.91.1|RIR","3.7.92":"3.7.92.1|RIR","4.3.4.1.1":"6.24.1.1|PPT 6.24.1.2|RIPBE 6.24.1.3|CIME1 6.24.1.4|RIGE 6.24.1.5|CIME2","4.3.4.1.2":"6.24.2.1|PPT 6.24.2.2|RIPBE 6.24.2.3|CIME1 6.24.2.4|RIGE 6.24.2.5|CIME2","4.3.4.1.3":"6.24.3.1|PPT 6.24.3.2|RIPBE 6.24.3.3|CIME","4.3.4.1.4":"6.24.4.1|PPT 6.24.4.2|RIPBE 6.24.4.3|CIME","4.3.4.1.5":"6.24.5.1|PPT 6.24.5.2|RIPBE 6.24.5.3|CIME1 6.24.5.4|RIGE 6.24.5.5|CIME2","4.3.4.1.7":"6.24.7.1|CIME","4.3.4.1.8":"6.24.8.1|CIME","4.3.4.1.9":"6.24.9.1|CIME","4.3.4.1.10":"6.24.10.1|CIME","4.3.4.1.11":"6.24.11.1|CIME","4.3.4.1.12":"6.24.12.1|PPT 6.24.12.2|RMTPR 6.24.12.3|RIPBE 6.24.12.4|CIME1 6.24.12.5|CIME2","4.3.4.1.13":"6.24.29.1|CIME","4.3.2.24":"6.22.88.1|CIME","4.3.2.25":"6.22.89.1|CIME","4.3.3.1.9":"6.23.9.2|CIME 6.23.9.1|RIPBE","4.3.3.1.10":"6.23.23.1|CIME","4.3.3.1.1":"6.23.1.3|CIME1 6.23.1.5|CIME2 6.23.1.1|PPT 6.23.1.4|RIGE 6.23.1.2|RIPBE","4.3.3.1.2":"6.23.2.3|CIME1 6.23.2.5|CIME2 6.23.2.1|PPT 6.23.2.4|RIGE 6.23.2.2|RIPBE","4.3.3.1.3":"6.23.3.2|CIME1 6.23.3.4|CIME2 6.23.3.3|RIGE 6.23.3.1|RIPBE","4.3.3.1.4":"6.23.4.3|CIME1 6.23.4.5|CIME2 6.23.4.1|PPT 6.23.4.4|RIGE 6.23.4.2|RIPBE","4.3.3.1.5":"6.23.5.3|CIME1 6.23.5.4|CIME2 6.23.5.1|PPT 6.23.5.2|RIPBE","4.3.3.1.6":"6.23.6.3|CIME1 6.23.6.5|CIME2 6.23.6.1|PPT 6.23.6.4|RIGE 6.23.6.2|RIPBE","4.3.3.1.7":"6.23.7.3|CIME1 6.23.7.5|CIME2 6.23.7.1|PPT 6.23.7.4|RIGE 6.23.7.2|RIPBE","4.3.3.1.8":"6.23.8.3|CIME1 6.23.8.4|CIME2 6.23.8.1|PPT 6.23.8.2|RIPBE","3.6.7":"3.6.7.1|EPEIR 3.6.7.5|RCIME 3.6.7.3|ENDR 3.6.7.4|RIDR 3.6.7.2|RITSR","3.6.10":"3.6.14.1|EPEIR 3.6.14.4|RCIME 3.6.14.2|ENDR 3.6.14.3|RIDR","4.3.2.8":"6.22.8.1|EVS 6.22.8.1|LP 6.22.8.2|RID 6.22.8.1|RIR","4.3.2.10":"6.22.10.1|EVS 6.22.10.1|LP 6.22.10.2|RID 6.22.10.1|RIR","3.6.1":"3.6.1.1|EVSJE 3.6.1.1|LPJE","3.12.1":"3.12.1.1|RIR","4.3.9.1":"6.20.3.1|CIME","4.3.9.2":"6.20.4.1|CIME","4.3.9.3":"6.20.5.1|CIME","4.3.9.4":"6.20.6.1|CIME","4.3.9.5":"6.20.7.1|CIME","4.3.9.6":"6.20.8.1|CIME1 6.20.8.2|CIME2","4.3.9.7":"6.20.9.1|RIP 6.20.9.2|CIME","4.3.9.8":"6.20.10.1|CIME1 6.20.10.2|CIME2","4.3.9.9":"6.20.11.1|CIME","4.3.9.10":"6.20.12.1|CIME","4.3.9.11":"6.20.13.1|CIME","4.3.9.12":"6.20.14.1|CIME","4.3.9.13":"6.20.15.1|CIME1 6.20.15.2|CIME2","4.3.9.14":"6.20.16.1|CIME","4.3.9.15":"6.20.17.1|CIME","3.2":"3.2.1.1|CONTROLTUB","3.8.1.1":"3.8.1.1|RUFF","3.8.1.2":"3.8.2.1|RUFF","3.8.1.3":"3.8.3.1|RUFF","3.8.1.4":"3.8.4.1|RUFF","3.8.2.1":"3.8.5.1|REP","3.8.2.2":"3.8.6.1|REP","3.8.2.3":"3.8.7.1|REP","3.8.2.4":"3.8.8.1|REP","3.8.2.5":"3.8.39.1|REP","3.8.3.1":"3.8.9.1|REP","3.8.3.2":"3.8.10.1|REP","3.8.3.3":"3.8.11.1|REP","3.8.3.4":"3.8.12.1|REP","3.8.3.5":"3.8.40.1|REP","3.8.4.1":"3.8.13.1|REP","3.8.4.2":"3.8.14.1|REP","3.8.4.3":"3.8.15.1|REP","3.8.4.4":"3.8.16.1|REP","3.8.5.1":"3.8.17.1|CONTROLTUB","3.8.5.2":"3.8.18.1|CONTROLTUB","3.8.5.3":"3.8.19.1|CONTROLTUB","3.8.5.4":"3.8.20.1|CONTROLTUB","3.8.6.1":"3.8.21.1|CONTROLTUB","3.8.6.2":"3.8.22.1|CONTROLTUB","3.8.6.3":"3.8.23.1|CONTROLTUB","3.8.7.1":"3.8.24.1|RLRCD","3.8.7.2":"3.8.25.1|RLRCD","3.8.7.3":"3.8.26.1|RLRCD","3.8.8":"3.8.27.1|RIR","3.8.9":"3.8.28.1|RIR","3.8.10":"3.8.29.1|RIR","3.8.11.1":"3.8.31.1|RIR 3.8.31.1|RLFAB","3.8.13.1":"3.8.34.1|CONTROLTUB","3.8.13.2":"3.8.35.1|CONTROLTUB","3.8.13.3":"3.8.36.1|CONTROLTUB","3.8.13.4":"3.8.37.1|CONTROLTUB","4.3.5.1.1":"6.11.1.1|RIR 6.11.1.1|CONTROLTUB 6.11.1.1|IS-XXXX.XX-YYYY-955-ZZZ-DDDD","4.3.5.1.2":"6.11.2.1|RIR 6.11.2.1|CONTROLTUB 6.11.2.1|IS-XXXX.XX-YYYY-955-ZZZ-DDDD","4.3.5.1.3":"6.11.3.1|RIR 6.11.3.1|CONTROLTUB 6.11.3.1|IS-XXXX.XX-YYYY-955-ZZZ-DDDD","4.3.5.2.1":"6.11.4.1|RIR 6.11.4.1|CONTROLTUB 6.11.4.1|IS-XXXX.XX-YYYY-955-ZZZ-DDDD","4.3.5.2.2":"6.11.5.1|RIR 6.11.5.1|CONTROLTUB 6.11.5.1|IS-XXXX.XX-YYYY-955-ZZZ-DDDD","4.3.5.2.3":"6.11.6.1|RIR 6.11.6.1|CONTROLTUB 6.11.6.1|IS-XXXX.XX-YYYY-955-ZZZ-DDDD","4.3.5.3.1":"6.11.7.1|RIR 6.11.7.1|CONTROLTUB 6.11.7.1|IS-XXXX.XX-YYYY-955-ZZZ-DDDD","4.3.5.3.2":"6.11.8.1|RIR 6.11.8.1|CONTROLTUB 6.11.8.1|IS-XXXX.XX-YYYY-955-ZZZ-DDDD","4.3.5.3.3":"6.11.9.1|RIR 6.11.9.1|CONTROLTUB 6.11.9.1|IS-XXXX.XX-YYYY-955-ZZZ-DDDD","4.3.5.4.1":"6.12.1.1|RIR 6.12.1.1|CONTROLTUB","4.3.5.4.2":"6.12.2.1|RIR 6.12.2.1|CONTROLTUB","4.3.5.4.3":"6.12.3.1|RIR 6.12.3.1|CONTROLTUB","4.3.5.4.4":"6.12.4.1|RIR 6.12.4.1|CONTROLTUB","4.3.5.5.1":"6.12.5.1|RIR 6.12.5.1|CONTROLTUB","4.3.5.5.2":"6.12.6.1|RIR 6.12.6.1|CONTROLTUB","4.3.5.5.3":"6.12.7.1|RIR 6.12.7.1|CONTROLTUB","4.3.5.5.4":"6.12.8.1|RIR 6.12.8.1|CONTROLTUB","4.3.5.6.1":"6.12.9.1|RIR 6.12.9.1|CONTROLTUB","4.3.5.6.2":"6.12.10.1|RIR 6.12.10.1|CONTROLTUB","4.3.5.6.3":"6.12.11.1|RIR 6.12.11.1|CONTROLTUB","4.3.5.6.4":"6.12.12.1|RIR 6.12.12.1|CONTROLTUB","4.3.5.7.1":"6.13.1.1|RLPIN 6.13.1.1|CONTROLTUB","4.3.5.7.2":"6.13.2.1|RLPIN 6.13.2.1|CONTROLTUB","4.3.5.7.3":"6.13.3.1|RLPIN 6.13.3.1|CONTROLTUB","4.3.5.7.4":"6.13.4.1|RLPIN 6.13.4.1|CONTROLTUB","4.3.5.8.1":"6.13.5.1|RLPIN 6.13.5.1|CONTROLTUB","4.3.5.8.2":"6.13.6.1|RLPIN 6.13.6.1|CONTROLTUB","4.3.5.8.3":"6.13.7.1|RLPIN 6.13.7.1|CONTROLTUB","4.3.5.8.4":"6.13.8.1|RLPIN 6.13.8.1|CONTROLTUB","4.3.5.9.1":"6.13.9.1|RLPIN 6.13.9.1|CONTROLTUB","4.3.5.9.2":"6.13.10.1|RLPIN 6.13.10.1|CONTROLTUB","4.3.5.9.3":"6.13.11.1|RLPIN 6.13.11.1|CONTROLTUB","4.3.5.9.4":"6.13.12.1|RLPIN 6.13.12.1|CONTROLTUB","4.3.5.10.1":"6.13.13.1|RLPIN 6.13.13.1|CONTROLTUB","4.3.5.10.2":"6.13.14.1|RLPIN 6.13.14.1|CONTROLTUB","4.3.5.10.3":"6.13.15.1|RLPIN 6.13.15.1|CONTROLTUB","4.3.5.10.4":"6.13.16.1|RLPIN 6.13.16.1|CONTROLTUB","4.3.5.11.1":"6.13.17.1|RLPIN 6.13.17.1|CONTROLTUB","4.3.5.11.2":"6.13.18.1|RLPIN 6.13.18.1|CONTROLTUB","4.3.5.11.3":"6.13.19.1|RLPIN 6.13.19.1|CONTROLTUB","4.3.5.11.4":"6.13.20.1|RLPIN 6.13.20.1|CONTROLTUB","4.3.5.12.1":"6.13.21.1|RLISOL 6.13.21.1|CONTROLTUB","4.3.5.12.2":"6.13.22.1|RLISOL 6.13.22.1|CONTROLTUB","4.3.5.12.3":"6.13.23.1|RLISOL 6.13.23.1|CONTROLTUB","4.3.5.12.4":"6.13.24.1|RLISOL 6.13.24.1|CONTROLTUB","4.3.5.13.1":"6.13.25.1|RLISOL 6.13.25.1|CONTROLTUB","4.3.5.13.2":"6.13.26.1|RLISOL 6.13.26.1|CONTROLTUB","4.3.5.13.3":"6.13.27.1|RLISOL 6.13.27.1|CONTROLTUB","4.3.5.13.4":"6.13.28.1|RLISOL 6.13.28.1|CONTROLTUB","4.3.5.14.1":"6.13.29.1|RLISOL 6.13.29.1|CONTROLTUB","4.3.5.14.2":"6.13.30.1|RLISOL 6.13.30.1|CONTROLTUB","4.3.5.14.3":"6.13.31.1|RLISOL 6.13.31.1|CONTROLTUB","4.3.5.14.4":"6.13.32.1|RLISOL 6.13.32.1|CONTROLTUB","4.3.5.15.1":"6.13.39.1|RLREVEST 6.13.39.1|CONTROLTUB","4.3.5.16.1":"6.30.1.1|RIR 6.30.1.1|CONTROLTUB","4.3.5.17.1":"6.14.1.1|RLMTCL 6.14.1.1|SUP.MOLA.SPIE","4.3.5.17.2":"6.14.2.1|RLMTCL","4.3.5.17.3":"6.14.3.1|RLMTCL","4.3.5.18.1":"6.13.40.1|RLREVEST 6.13.40.1|CONTROLTUB","4.3.5.20.1":"6.30.2.1|CTPT 6.30.2.1|RLSUP 6.30.2.1|CTF 6.30.2.1|CONTROLTUB","4.3.5.21":"6.32.1.1|RIR","6.2":"7.2.1.1|CLT 7.2.1.1|CSV 7.2.1.1|RIVVT 7.2.1.1|CRL 7.2.1.1|CTF 7.2.1.1|CERS 7.2.1.1|RCCTS 7.2.2.1|CTEE 7.2.2.1|CTPE","4.3.11.1":"6.19.27.1|RIMTET","4.3.11.2":"6.19.28.1|RIMTET","4.3.11.3":"6.19.29.1|RIMTET","4.3.11.4":"6.19.30.1|RIMTET","4.3.11.5":"6.19.31.1|RIMTET","4.3.11.6":"6.19.32.1|RIMTET","4.3.11.7":"6.19.33.1|RIMTET","4.3.11.8":"6.19.34.1|RIMTET","4.3.11.9":"6.19.35.1|RIMTET","4.3.11.10":"6.19.36.1|RILITCT","4.3.11.11":"6.19.37.1|RIMIEE","4.3.2.16":"6.22.16.1|RAQ 6.22.16.1|RATMQ 6.22.16.1|RIR","3.5.2":"3.5.2.2|RCIME 3.5.2.1|RDRF 3.5.2.1|RIR 3.5.2.1|RIFRNF 3.5.2.1|RARNF","3.5.3":"3.5.3.3|RCIME 3.5.3.1|EPSR 3.5.3.2|REVS 3.5.3.1|IEISR 3.5.3.2|LPR","3.5.15":"3.5.65.1|RCIME","3.5.16":"3.5.13.3|RCIME 3.5.13.1|RDIT 3.5.13.1|RIR 3.5.13.2|RIITR","3.5.17":"3.5.66.1|RCIME 3.5.66.1|RIR","3.5.18":"3.5.77.3|RCIME 3.5.77.1|RIR 3.5.77.1|RCIMCR 3.5.77.2|RRIDC","3.5.13":"3.5.17.1|RDIT 3.5.17.1|RIR","4.3.2.11":"6.22.11.1|RID 6.22.11.1|RIMDT 6.22.11.1|RIR","4.3.2.12":"6.22.12.1|RID 6.22.12.1|RIMJ 6.22.12.1|RIR","4.3.2.13":"6.22.13.1|RID 6.22.13.1|RIMV 6.22.13.1|RIR","4.3.2.19":"6.22.83.1|RID 6.22.83.1|RIMG 6.22.83.1|RIR","4.3.2.20":"6.22.84.1|RID 6.22.84.1|RIMHB 6.22.84.1|RIR","4.3.2.21":"6.22.85.1|RID 6.22.85.1|RIMCD 6.22.85.1|RIR","4.3.2.22":"6.22.86.1|RID 6.22.86.1|RIMPV 6.22.86.1|RIR","4.3.2.23":"6.22.87.1|RID 6.22.87.1|RIMCV 6.22.87.1|RIR","4.3.2.3":"6.22.3.1|RIFP 6.22.3.1|RIR","4.3.2.17":"6.22.17.1|RIFP 6.22.17.1|RIR","4.3.3.3.1":"6.23.18.1|RIFP","4.3.3.3.5":"6.23.15.1|RIFP","4.3.2.26":"6.23.19.1|RII 6.23.19.2|RMCME","4.3.3.3.2":"6.23.19.1|RII 6.23.19.2|RMCME","4.3.3.3.3":"6.23.20.1|RII","4.3.2.2":"6.22.2.1|RIIT 6.22.2.1|RIR","4.3.2.9":"6.22.9.1|RIIT 6.22.9.1|RIR","4.3.2.15":"6.22.15.1|RIIT 6.22.15.1|RIR","4.3.2.18":"6.22.18.1|RIIT 6.22.18.1|RIR 6.22.18.1|RMCME","4.3.3.3.4":"6.23.21.1|RIP 6.23.21.1|RTA","3.5.9":"3.5.11.1|RIR 3.5.11.1|RIRP 3.5.11.1|RTAR","3.6.4":"3.6.4.1|RIR 3.6.4.1|RRII","3.6.5":"3.6.5.1|RIR","3.6.6":"3.6.6.1|RIR 3.6.6.1|RIFPR","3.6.8":"3.6.8.1|RIR","3.6.9":"3.6.9.1|RIR","4.3.2.1":"6.22.1.1|RIR 6.22.1.1|RIFRNF 6.22.1.1|RARNF","4.3.2.4":"6.22.4.1|RIR 6.22.4.1|RIFRF 6.22.4.1|RARF","4.3.2.5":"6.22.5.1|RIR 6.22.5.1|RIFRNF 6.22.5.1|RARNF","4.3.2.6":"6.22.6.1|RIR 6.22.6.1|RIFRNF 6.22.6.1|RARNF","4.3.2.7":"6.22.7.1|RIR 6.22.7.1|RIFRNF 6.22.7.1|RARNF","4.3.2.14":"6.22.14.1|RIR","3.6.3":"3.6.3.1|RUFF","3.6.2":"3.6.2.1|USJE","7.2":"7.2.1.1|RCCTS 7.2.2.1|RCCEE 7.2.2.1|RCCED 7.2.2.1|RCCES 7.2.3.1|RTDPN 7.2.3.1|RTDCJE 7.2.3.1|RTDDB 7.2.3.1|RTDBT 7.2.3.1|RTDCB 7.2.3.1|RTDCF 7.2.3.1|RTDCE 7.2.3.1|RTDRS 7.2.3.1|RTDTF 7.2.3.1|RTDTS 7.2.3.1|RTDLM 7.2.3.1|RTDMT 7.2.3.1|RTDSPDA 7.2.3.1|RTDES 7.2.3.1|RTDTE 7.2.3.1|RTDBSE 7.2.3.1|RTDCFU 7.2.3.1|RTDCJT 7.2.3.1|RTDCV 7.2.3.1|RTDPP 7.2.3.1|RTDDO 7.2.3.1|RTDSW 7.2.3.1|RTDLC 7.2.3.1|RTDTL 7.2.3.1|RTDCT 7.2.3.1|RTDDJ 7.2.3.1|RTDRP 7.2.3.1|RTDBE 7.2.4.1|CTME 7.2.5.1|CTECRI 7.2.6.1|CRE 7.2.6.1|CRF 7.2.6.1|CRP 7.2.6.1|CRM 7.2.6.1|CRCN 7.2.6.1|CRSMM 7.2.6.1|CRSDF 7.2.7.1|CTMI 7.2.8.1|CTFI 7.2.9.1|CCM","7.2.":"7.2.10.1|RTACS","7.3":"7.3.1.1|ATCT 7.3.1.2|TREINCT","7.7":"7.7.1.1|RIRSS","8.1":"8.1.1.1|RAOMODD 8.1.2.1|RAOMODN","8.2":"8.2.1.1|RAOEQPD 8.2.2.1|RAOEQPN","9.1":"9.1.1.1|TREINPB","9.2":"9.2.1.1|ATPB-INSP 9.2.2.1|ATPB-AOP-ADM 9.2.3.1|ATPB-AOP-HE"};
  var CODS_MULTI = ['US_ME.SPIE', 'RIR_STH', 'US_ME'];

  // ================= nucleo (sem tela) =================
  function up(s) { return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().trim(); }
  function toks(s) { return up(s).split(/[^A-Z0-9]+/).filter(Boolean); }
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function num(t) { return String(parseInt(t, 10)); }

  // De-Para: linhas "DE=PARA" (aceita = ; tab)
  function lerDePara(txt) {
    return String(txt || '').split(/\r?\n/).map(function (l) {
      var p = l.split(/\s*[=;\t]\s*/);
      return p.length >= 2 && up(p[0]) && up(p[1]) ? [up(p[0]), up(p[1])] : null;
    }).filter(Boolean);
  }
  function aplicarDePara(s, dp) {
    var t = up(s);
    dp.forEach(function (p) {
      t = t.replace(new RegExp('(^|[^A-Z0-9])' + esc(p[0]) + '(?=[^A-Z0-9]|$)', 'g'), '$1' + p[1]);
    });
    return t;
  }

  // Componente: tira o prefixo curto (REM_PIN_) e fica com o miolo
  function corpoComp(c) {
    var s = up(c), p = s.split('_');
    while (p.length > 1 && /^[A-Z]{1,4}$/.test(p[0])) p.shift();
    return p.join('_');
  }

  // Relatorio: CZ6_RNEST_U22_6.10.4.1_CVL_RAEM_<corpo>-003_0
  function revDe(r) {
    var rv = String(r.revision == null ? '' : r.revision).trim();
    if (!rv) { var m = String(r.name).match(/_([0-9A-Za-z]+)$/); rv = m ? m[1] : ''; }
    return rv;
  }
  function revRank(r) {
    var rv = revDe(r);
    if (/^\d+$/.test(rv)) return parseInt(rv, 10);
    if (/^[A-Za-z]+$/.test(rv)) return 100 + rv.toUpperCase().charCodeAt(0) - 64 + (rv.length - 1) * 26;
    return -1;
  }
  function baseName(r) {
    var rv = revDe(r), n = String(r.name);
    if (rv && n.slice(-(rv.length + 1)).toUpperCase() === ('_' + rv).toUpperCase()) return n.slice(0, -(rv.length + 1));
    return n;
  }
  function partesRel(base) {
    var s = up(base), seq = '', m = s.match(/-(\d{3})$/);
    if (m) { seq = m[1]; s = s.slice(0, -4); }
    var p = s.split('_'), i = -1;
    for (var k = 0; k < p.length; k++) if (/^\d+(\.\d+)+$/.test(p[k])) { i = k; break; }
    var corpo, tipo = '';
    if (i >= 0 && p.length > i + 3) {
      var ini = i + 3; tipo = p[i + 2];
      CODS_MULTI.forEach(function (c) { var q = c.split('_'); if (ini === i + 3 && p.slice(i + 2, i + 2 + q.length).join('_') === c && p.length > i + 1 + q.length) { tipo = c; ini = i + 2 + q.length; } });
      corpo = p.slice(ini).join('_');
    }
    else corpo = p[p.length - 1];
    return { familia: s, corpo: corpo, seq: seq, tipo: tipo, etapa: i >= 0 ? p[i] : '' };
  }

  // ---------- dicionario ----------
  function normItem(s) { return String(s == null ? '' : s).trim().replace(/,/g, '.').replace(/\.+$/, ''); }
  function regrasDe(item) {
    var v = DIC[normItem(item)];
    if (!v) return null;
    return v.split(' ').map(function (x) { var q = x.split('|'); return { etapa: q[0], cod: up(q[1]) }; })
      .filter(function (r) { return /^[A-Z0-9_.]+$/.test(r.cod); }); // ignora DB-..., IS-... (nao sao nomes do SGP)
  }
  function permitido(nome, regras) {
    if (!regras) return true;
    var n = up(nome);
    return regras.some(function (r) { return new RegExp('_' + esc(r.etapa) + '_[A-Z0-9]+_' + esc(r.cod) + '_').test(n); });
  }
  function textoRegras(regras) { return regras.map(function (r) { return r.etapa + ' ' + r.cod; }).join(', '); }

  // ---------- nota ----------
  function lev(a, b) {
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) d[i] = [i];
    for (j = 0; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }
  function simPal(a, b) {
    if (a === b) return 1;
    if (a.replace(/S$/, '') === b.replace(/S$/, '')) return 0.97;
    if (a.length < 4 || b.length < 4) return 0;
    var s = 1 - lev(a, b) / Math.max(a.length, b.length);
    return s >= 0.8 ? s : 0;
  }
  function separa(ts) {
    var n = [], w = [];
    // codigo com numero = identificador (tem que bater exato); so letras = palavra (aceita parecida)
    ts.forEach(function (t) { if (/^\d+$/.test(t)) n.push(num(t)); else if (/\d/.test(t)) n.push(t); else if (!IGNORAR[t]) w.push(t); });
    return { n: n, w: w };
  }
  // compara o miolo do componente com o miolo do relatorio
  function nota(corpoC, rel) {
    var C = separa(toks(corpoC)), R = separa(toks(rel.corpo));
    var nOk = C.n.join('-') === R.n.join('-') || (rel.seq && C.n.join('-') === R.n.concat([num(rel.seq)]).join('-'));
    var kp = 0; while (kp < C.n.length && kp < R.n.length && C.n[kp] === R.n[kp]) kp++;
    var prefOk = !nOk && kp === R.n.length && R.n.length < C.n.length; // componente tem codigo a mais (talvez no final)
    var semC = [], usado = {}, m = 0;
    if (C.w.join('') === R.w.join('')) m = R.w.length; // CABLE-RACK x CABLERACK
    else {
      R.w.forEach(function (wr) {
        var best = -1, bs = 0;
        C.w.forEach(function (wc, k) { if (!usado[k]) { var s = simPal(wc, wr); if (s > bs) { bs = s; best = k; } } });
        if (best >= 0) { usado[best] = 1; m += bs; }
      });
    }
    var wScore;
    if (!C.w.length && !R.w.length) wScore = 1;
    else if (C.w.join('') === R.w.join('')) wScore = 1;
    else wScore = 0.5 * (2 * m / (C.w.length + R.w.length)) + 0.5 * (R.w.length ? m / R.w.length : 0);
    var sobraC = C.w.filter(function (w, k) { return !usado[k]; });
    var sobraR = R.w.filter(function (wr) { return !C.w.some(function (wc) { return simPal(wc, wr) > 0; }); });
    var v = Math.round(100 * wScore * (nOk || prefOk ? 1 : 0.5));
    // final do componente que o relatorio nao tem (palavra a mais no meio pode faltar; no final nao)
    var todos = C.w.join('') === R.w.join('');
    var seqC = toks(corpoC).filter(function (t) { return !IGNORAR[t]; }), wi = 0, ni = 0, ult = -1;
    seqC.forEach(function (t, k) {
      var ok;
      if (/\d/.test(t)) { ok = nOk || ni < kp; ni++; }
      else { ok = todos || !!usado[wi]; wi++; }
      if (ok) ult = k;
    });
    var faltaFim = seqC.slice(ult + 1);
    return { nota: v, numOk: nOk, prefOk: prefOk, sobraC: sobraC, sobraR: sobraR, faltaFim: faltaFim };
  }

  // agrupa por relatorio (ultima revisao) e depois por familia (corpo sem -001/-002)
  function avaliar(corpoC, lista, filtroNome, regras) {
    var g = {};
    lista.forEach(function (r) {
      if (filtroNome && up(r.name).indexOf(filtroNome) < 0) return;
      if (!permitido(r.name, regras)) return;
      var k = up(baseName(r));
      if (!g[k]) g[k] = [];
      g[k].push(r);
    });
    var fam = {};
    Object.keys(g).forEach(function (k) {
      var c = g[k].sort(function (a, b) { return revRank(b) - revRank(a) || b.id - a.id; });
      var p = partesRel(k);
      if (!fam[p.familia]) fam[p.familia] = { familia: p.familia, corpo: p.corpo, tipo: p.tipo, etapa: p.etapa, seq: p.seq, rels: [] };
      fam[p.familia].rels.push({ r: c[0], nRev: c.length, seq: p.seq });
    });
    return Object.keys(fam).map(function (k) {
      var f = fam[k];
      f.av = nota(corpoC, f);
      f.rels.sort(function (a, b) { return a.r.name < b.r.name ? 1 : -1; });
      return f;
    }).filter(function (f) { return f.av.nota >= NOTA_MIN || f.av.numOk || f.av.prefOk; })
      .sort(function (a, b) { return b.av.nota - a.av.nota; });
  }

  // decide a situacao a partir das familias avaliadas
  function decidir(fams) {
    var todas = fams;
    var semFim = fams.filter(function (f) { return (f.av.numOk || f.av.prefOk) && f.av.faltaFim.length && f.av.nota >= NOTA_MIN; });
    fams = fams.filter(function (f) { return f.av.numOk && !f.av.faltaFim.length && f.av.nota >= NOTA_MIN; }); // codigos tem que bater
    if (!fams.length && semFim.length) return { sit: 'AGUARDAR CRIACAO', escolhidas: [], cand: semFim.slice(0, 3), semFim: semFim };
    if (!fams.length) return { sit: 'NAO ENCONTRADO', escolhidas: [], cand: todas.slice(0, 3) };
    var top = fams[0].av.nota;
    var escolhidas = fams.filter(function (f) { return f.av.nota === top; });
    var corpos = {}; escolhidas.forEach(function (f) { corpos[f.corpo] = 1; });
    var proximas = fams.filter(function (f) { return f.av.nota < top && f.av.nota >= top - 5 && !corpos[f.corpo]; });
    var sit = top >= NOTA_OK ? 'OK' : 'REVISAR';
    if (Object.keys(corpos).length > 1 || (sit === 'OK' && proximas.length)) sit = 'AMBIGUO';
    return { sit: sit, escolhidas: escolhidas, cand: proximas.slice(0, 3) };
  }

  // sugestao de De-Para: uma palavra sobrando de cada lado, numeros iguais
  function sugestao(f) {
    var a = f.av;
    return a.numOk && a.sobraC.length === 1 && a.sobraR.length === 1 ? a.sobraC[0] + '=' + a.sobraR[0] : '';
  }

  // termos de busca: miolo inteiro, palavras mais longas, trecho numerico
  function termos(corpoC) {
    var C = separa(toks(corpoC));
    var pals = C.w.filter(function (w) { return w.length >= 4; }).sort(function (a, b) { return b.length - a.length; }).slice(0, 2);
    var mn = (corpoC.match(/\d+(?:[-_]\d+)*/g) || []).sort(function (a, b) { return b.length - a.length; })[0] || '';
    return { inteiro: corpoC, palavras: pals, numeros: mn.length >= 2 ? mn : '' };
  }

  var NUCLEO = { up: up, toks: toks, lerDePara: lerDePara, aplicarDePara: aplicarDePara, corpoComp: corpoComp,
    partesRel: partesRel, regrasDe: regrasDe, permitido: permitido, nota: nota, avaliar: avaliar, decidir: decidir, sugestao: sugestao, termos: termos, baseName: baseName };
  if (typeof document === 'undefined') { if (typeof module !== 'undefined') module.exports = NUCLEO; return; }

  // ================= SGP =================
  var CFG = {
    projectId: (window.SelectedProject && window.SelectedProject.id) || 533,
    userId: parseInt(localStorage.getItem('sgpq_uid') || '8070', 10),
    api: 'https://api.sgpar.app/api/Checklist/',
    maxPaginas: 15
  };
  var parar = false, cache = {}, ultimo = null;

  function ajax(o) {
    return new Promise(function (res) {
      $.ajax(Object.assign({ success: function (d) { res(d); }, error: function (e) { res({ __err: e.status || 'erro' }); } }, o));
    });
  }
  async function buscar(termo) {
    var k = up(termo);
    if (cache[k]) return cache[k];
    var out = [], page = 1, tot = 1;
    while (page <= tot && page <= CFG.maxPaginas && !parar) {
      var l = await ajax({ type: 'POST', url: CFG.api + 'GetAllPaged', contentType: 'application/json',
        data: JSON.stringify({ ProjectId: CFG.projectId, Page: page, PageSize: 100, UserId: CFG.userId, OnlyMine: false, IsMyApprovals: false, IsReleaseAppBatch: false,
          FilterJson: JSON.stringify([{ field: 'Name', logic: 'AND', op: 'contains', value: termo }]), SortField: '', SortDir: '', ExportAllRows: false, ShowAllRevisions: true }) });
      if (l.__err) throw new Error('erro de consulta ' + l.__err);
      out = out.concat(l.data || []);
      tot = l.totalPages || 1; page++;
    }
    if (tot > CFG.maxPaginas) out.__cortado = true;
    cache[k] = out;
    return out;
  }

  async function procurar(comp, item, dp, filtroNome) {
    var regras = item ? regrasDe(item) : null;
    var corpoOrig = corpoComp(comp), corpoC = aplicarDePara(corpoOrig, dp);
    var t = termos(corpoC), vistos = {}, lista = [], usados = [], cortado = false;
    async function junta(termo) {
      if (!termo || usados.indexOf(termo) >= 0) return;
      usados.push(termo);
      var l = await buscar(termo);
      if (l.__cortado) cortado = true;
      l.forEach(function (r) { if (!vistos[r.id]) { vistos[r.id] = 1; lista.push(r); } });
    }
    var etapas = [[t.inteiro], t.palavras, [t.numeros]], fams = [], d = null;
    for (var e = 0; e < etapas.length && !parar; e++) {
      for (var j = 0; j < etapas[e].length; j++) await junta(etapas[e][j]);
      fams = avaliar(corpoC, lista, filtroNome, regras);
      d = decidir(fams);
      if (d.sit === 'OK') break;
    }
    d.item = item; d.regras = regras;
    d.semItemNoDic = !!item && !regras;
    if (regras && d.sit !== 'OK') { // existe com esse nome, mas em outra etapa/tipo?
      var fora = decidir(avaliar(corpoC, lista, filtroNome, null));
      if (fora.escolhidas.length) d.fora = fora.escolhidas.map(function (f) { return f.familia + ' (' + (f.etapa || '?') + ' ' + (f.tipo || '?') + ')'; });
    }
    d.depara = corpoC !== corpoOrig;
    d.busca = usados.join(' | ');
    d.cortado = cortado;
    return d;
  }

  var COLS = ['componente', 'item_ppu', 'relatorio', 'etapa', 'revisao', 'revisoes', 'status_sgp', 'tipo', 'nota', 'situacao', 'sugestao_depara', 'obs'];
  function csv(rows) {
    function f(v) { return String(v == null ? '' : v).replace(/[\r\n;]+/g, ' ').replace(/"/g, "'"); }
    return '﻿' + COLS.join(';') + '\r\n' + rows.map(function (r) { return COLS.map(function (c) { return f(r[c]); }).join(';'); }).join('\r\n');
  }
  function linhas(comp, d) {
    var obs = [];
    if (d.depara) obs.push('De-Para aplicado');
    if (d.semItemNoDic) obs.push('item ' + d.item + ' nao esta no Dicionario - sem filtro de tipo');
    if (d.regras && d.sit !== 'OK') obs.push('item ' + d.item + ' aceita: ' + textoRegras(d.regras));
    if (d.fora) obs.push('ha relatorio com esse nome em outro item/tipo (nao usado): ' + d.fora.slice(0, 3).join(', '));
    if (d.cortado) obs.push('busca grande, resultado pode estar incompleto');
    if (d.sit === 'AMBIGUO') obs.push('mais de um relatorio com nota parecida - conferir');
    if (d.semFim) obs.push('existe so sem o final "' + d.semFim[0].av.faltaFim.join('-') + '": ' + d.semFim.slice(0, 2).map(function (f) { return f.familia; }).join(', ') + ' - o relatorio deste componente ainda nao foi criado');
    if (d.cand.length && d.sit !== 'OK' && !d.semFim) obs.push('candidatos: ' + d.cand.map(function (f) { return f.familia + ' (' + f.av.nota + ')'; }).join(', '));
    if (!d.escolhidas.length) return [{ componente: comp, item_ppu: d.item, situacao: d.sit, obs: obs.concat(['buscado: ' + d.busca]).join('; '),
      sugestao_depara: d.cand.length ? sugestao(d.cand[0]) : '' }];
    var out = [];
    d.escolhidas.forEach(function (f) {
      f.rels.forEach(function (x) {
        out.push({ componente: comp, item_ppu: d.item, relatorio: x.r.name, etapa: f.etapa, revisao: revDe(x.r), revisoes: x.nRev, status_sgp: x.r.statusName || x.r.status,
          tipo: f.tipo, nota: f.av.nota, situacao: d.sit, sugestao_depara: d.sit === 'OK' ? '' : sugestao(f), obs: obs.join('; ') });
      });
    });
    return out;
  }
  function hoje() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function baixar(nome, txt) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' })); a.download = nome;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  async function copiar(txt) {
    try { await navigator.clipboard.writeText(txt); return true; }
    catch (e) { var ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); var ok = document.execCommand('copy'); ta.remove(); return ok; }
  }

  // ================= janelinha =================
  var old = document.getElementById('sgpn_box'); if (old) old.remove();
  var box = document.createElement('div'); box.id = 'sgpn_box';
  box.style.cssText = 'position:fixed;top:60px;right:20px;width:500px;z-index:99999;background:#fff;border:2px solid #1f4e79;border-radius:8px;padding:12px;font:13px Arial;box-shadow:0 4px 16px #0006;max-height:85vh;overflow:auto';
  var dpSalvo = localStorage.getItem('sgpn_depara');
  if (dpSalvo == null) dpSalvo = 'GROU=GRACIM';
  box.innerHTML = '<b>SGP Nomes v' + VERSAO + ' (somente leitura)</b><br>Cole componente e ITEM DA PPU (duas colunas do Excel, um por linha). Sem item, nao filtra o tipo.<br>' +
    '<textarea id="sgpn_t" style="width:100%;height:130px;margin:6px 0" placeholder="REM_PIN_EM-CABLERACK-PIPERACK-EIXO-29-30&#9;4.3.6.3"></textarea>' +
    '<div>De-Para (um por linha, <i>nome no componente=nome no relatorio</i>). Fica salvo neste PC.</div>' +
    '<textarea id="sgpn_dp" style="width:100%;height:60px;margin:4px 0">' + dpSalvo.replace(/</g, '&lt;') + '</textarea>' +
    '<div>So relatorios contendo (opcional): <input id="sgpn_f" size="14" placeholder="ex.: _RAEM_"></div>' +
    '<div>Codigo do usuario SGP: <input id="sgpn_u" size="8" value="' + CFG.userId + '"></div>' +
    '<div style="margin-top:6px"><button id="sgpn_go">Buscar nomes</button> <button id="sgpn_p">Parar</button> ' +
    '<button id="sgpn_c">Copiar nomes OK</button> <button id="sgpn_csv">Baixar CSV</button> <button id="sgpn_x">Fechar</button></div>' +
    '<div id="sgpn_s" style="margin-top:6px;white-space:pre-wrap;font-size:12px"></div>' +
    '<div style="margin-top:8px;font-size:11px;color:#555">Elaborado por: Dennis Ribeiro</div>';
  document.body.appendChild(box);
  var $s = document.getElementById('sgpn_s');
  function st(t) { $s.textContent = t; }
  document.getElementById('sgpn_x').onclick = function () { parar = true; box.remove(); };
  document.getElementById('sgpn_p').onclick = function () { parar = true; st($s.textContent + '\nParando...'); };

  document.getElementById('sgpn_go').onclick = async function () {
    parar = false;
    var vistosL = {}, comps = [];
    document.getElementById('sgpn_t').value.split(/\r?\n/).forEach(function (l) {
      var c = l.split(/\t|;/).map(function (x) { return x.trim(); }).filter(Boolean);
      if (!c.length) return;
      var item = '', comp = '';
      c.forEach(function (x) { if (!item && /^\d+([.,]\d+)*\.?$/.test(x)) item = normItem(x); else if (!comp) comp = x; });
      if (!comp || /^componente/i.test(comp)) return;
      var k = comp + '|' + item; if (vistosL[k]) return; vistosL[k] = 1;
      comps.push({ comp: comp, item: item });
    });
    if (!comps.length) { st('Lista vazia.'); return; }
    var dpTxt = document.getElementById('sgpn_dp').value;
    try { localStorage.setItem('sgpn_depara', dpTxt); } catch (e) {}
    var dp = lerDePara(dpTxt), filtro = up(document.getElementById('sgpn_f').value);
    var uid = parseInt(document.getElementById('sgpn_u').value, 10);
    if (uid > 0) { CFG.userId = uid; try { localStorage.setItem('sgpq_uid', String(uid)); } catch (e) {} }

    var rows = [], cont = { OK: 0, REVISAR: 0, AMBIGUO: 0, 'AGUARDAR CRIACAO': 0, 'NAO ENCONTRADO': 0, ERRO: 0 };
    for (var i = 0; i < comps.length && !parar; i++) {
      st('Buscando ' + (i + 1) + '/' + comps.length + ': ' + comps[i].comp + (comps[i].item ? ' (item ' + comps[i].item + ')' : ''));
      try {
        var d = await procurar(comps[i].comp, comps[i].item, dp, filtro);
        cont[d.sit]++;
        rows = rows.concat(linhas(comps[i].comp, d));
      } catch (e) { cont.ERRO++; rows.push({ componente: comps[i].comp, item_ppu: comps[i].item, situacao: 'ERRO', obs: e.message }); }
    }
    ultimo = rows;
    var conf = rows.filter(function (r) { return r.situacao !== 'OK'; });
    var vistos = {};
    var txt = (parar ? 'PARADO. ' : 'Pronto. ') + comps.length + ' componente(s): OK ' + cont.OK + ', revisar ' + cont.REVISAR +
      ', ambiguo ' + cont.AMBIGUO + ', aguardar criacao ' + cont['AGUARDAR CRIACAO'] + ', nao encontrado ' + cont['NAO ENCONTRADO'] + (cont.ERRO ? ', erro ' + cont.ERRO : '') + '\n' +
      rows.filter(function (r) { return r.situacao === 'OK'; }).length + ' relatorio(s) OK. Use "Copiar nomes OK" ou "Baixar CSV".';
    if (conf.length) txt += '\n\nConferir:\n' + conf.filter(function (r) { var k = r.componente + r.situacao; if (vistos[k]) return false; vistos[k] = 1; return true; })
      .map(function (r) { return '- ' + r.componente + ': ' + r.situacao + (r.relatorio ? ' -> ' + r.relatorio + ' (nota ' + r.nota + ')' : '') +
        (r.sugestao_depara ? ' | sugestao De-Para: ' + r.sugestao_depara : '') + (r.obs ? ' | ' + r.obs : ''); }).join('\n');
    st(txt);
  };
  document.getElementById('sgpn_c').onclick = async function () {
    if (!ultimo) { st('Clique primeiro em "Buscar nomes".'); return; }
    var n = ultimo.filter(function (r) { return r.situacao === 'OK' && r.relatorio; }).map(function (r) { return r.relatorio; });
    n = n.filter(function (x, i) { return n.indexOf(x) === i; });
    var ok = await copiar(n.join('\r\n'));
    st((ok ? n.length + ' nome(s) copiados. Cole no SGP PDF ou no SGP Qtd.' : 'Nao consegui copiar. Use o CSV.') + '\n\n' + $s.textContent);
  };
  document.getElementById('sgpn_csv').onclick = function () {
    if (!ultimo) { st('Clique primeiro em "Buscar nomes".'); return; }
    baixar('SGP_Nomes_' + hoje() + '.csv', csv(ultimo));
  };

  window.SGPN = Object.assign({ buscar: buscar, procurar: procurar }, NUCLEO);
})();
