# LexisFlow para escritórios brasileiros

## Implementação local atual

Acesse Consultas no menu ou Consultas públicas no login. A aplicação local usa CNPJ.ws para CNPJ numérico, ViaCEP para CEP, DataJud para número CNJ de TJ, TRF e TRT e DJEN para OAB com UF ou número CNJ. Os parâmetros são enviados ao respectivo provedor. O acompanhamento opcional repete a busca da página e intervalo atuais enquanto a tela permanece aberta. Execute node teste-consultas.mjs com o servidor em 4317 para testar as fontes públicas.

Agenda e financeiro usa a coleção tasks e o campo createdBy. Confira a migração e as regras antes de cadastrar informações reais. Os simuladores e o prazo estimado dependem de revisão humana. Os modelos editáveis funcionam sem IA. O servidor local lê GEMINI_API_KEY e opcionalmente GEMINI_MODEL via .env apenas para a geração assistida. Não exponha este servidor na internet. A API de minutas ainda precisa de autenticação no servidor e controle de consumo antes de uso compartilhado.

## Diagnóstico inicial antes das alterações

O projeto usa React, Express, login Google e Firestore. Há cadastros de clientes e processos, tarefas, lançamentos de horas e geração de minutas. A consulta DataJud pelo número CNJ tenta localizar o tribunal estadual, federal ou trabalhista. Erros e ausência de resultados chegam ao cliente como o mesmo valor. O painel tem indicadores fixos como “+2 este mês”. Substituir por cálculos verificáveis antes de usar em gestão.

A Central de consultas pesquisa os registros carregados da conta e abre fontes externas separadamente. O CPF/CNPJ é opcional, informado pelo usuário e sem validação oficial. A busca tolera pontuação e acentos. A cobertura depende dos dados cadastrados. Para bases grandes, paginar e consultar por índice no servidor.

## Ordem de entrega e critérios de aceite

1. **Sigilo e acesso.** Testar regras em emulador com duas contas e acesso anônimo. Bloquear leitura, alteração de titular e promoção de perfil indevidas. Inventariar tarefas sem createdBy e casos compartilhados antes de publicar. A regra local usa o criador como dono. Para equipes, migrar para escritórios, membros convidados, funções e restrições por processo. Testar restauração de backup, revogação de acesso e auditoria. O Vite injeta a chave Gemini no cliente quando configurada. Mover a geração para backend autenticado com limites, minimizar dados e revisar o fornecedor antes de enviar documentos reais.
2. **Prazos e comunicações.** Montar caixa de entrada de publicações com fonte, tribunal, OAB, data de disponibilização, publicação, ciência e responsável. Distinguir DJEN e Domicílio. Deduplicar comunicações, destacar falhas de sincronização e exigir confirmação da contagem. Testar feriados locais, suspensões, calendários diferentes, substituição do responsável e alertas de contingência. Registrar protocolo e comprovante de cumprimento.
3. **Atendimento e processos.** Implantar triagem, verificação de conflito entre partes, representantes e empresas relacionadas, procurações, propostas e contratos. Registrar instância, fase, valor, pedidos, risco, audiências e histórico. Separar indisponibilidade, processo não encontrado e resposta válida do DataJud. Conferir atualizações com a fonte oficial.
4. **Diligências.** Vincular cada pesquisa a caso, parte, finalidade, fundamento, responsável, data, fonte, custo, evidência, prazo de revisão e descarte. Separar endereço declarado, endereço de correspondência, imóvel registrado e endereço confirmado. Registrar tentativa de citação e devolução. Distinguir indício de titularidade, certidão, ônus, penhora e baixa. Resultado negativo deve indicar cobertura e data. Para fontes restritas, preparar minuta revisável, registrar decisão e anexar resposta autorizada.
5. **Documentos e pesquisa jurídica.** Biblioteca de modelos por área, versões, permissões, OCR, assinatura e recibos. Vincular jurisprudência à decisão original com tribunal, data e número. Bloquear envio automático de minutas sem revisão humana.
6. **Financeiro e cliente.** Separar horas de honorários fixos, êxito, parcelas, custas, reembolsos e repasses. Conciliar por processo. Portal por convite com documentos selecionados, pendências e mensagens. Testar que um cliente nunca vê conteúdo de outro.
7. **Especialidades.** Validar com usuários as primeiras áreas atendidas. Exemplos incluem cálculos trabalhistas e acordos, histórico previdenciário, inventários e partilhas, execução e acompanhamento de garantias. Medir prazos sem responsável, atrasos, recebíveis e tempo de atendimento.

## Fontes e limites

- [LGPD, arts. 6º, 7º, 11 e 46](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm) exige avaliação de finalidade, necessidade, hipótese legal e segurança. Avaliar separadamente os dados sensíveis. Registrar o fundamento aplicável em cada fluxo.
- [CPC, art. 319](https://planalto.gov.br/ccivil_03/_ato2015-2018/2015/lei/l13105compilada.htm#art319) prevê a possibilidade de pedir diligências ao juiz quando faltam informações para a inicial.
- [DataJud](https://www.cnj.jus.br/api-publica/) fornece metadados públicos. Acompanhar [comunicações processuais](https://www.cnj.jus.br/programas-e-acoes/processo-judicial-eletronico-pje/comunicacoes-processuais/) separadamente.
- [CPF](https://www.gov.br/pt-br/servicos/consultar-cadastro-de-pessoas-fisicas) e [CNPJ](https://www.gov.br/pt-br/servicos/consultar-cadastro-nacional-de-pessoas-juridicas) têm escopos distintos. O quadro societário é consultado a partir da empresa.
- [Pesquisa Qualificada do ONR](https://registradores.onr.org.br/Downloads/manuais2021/SAEC_PesquisaQualificada.pdf). Verificar requisitos e abrangência antes de contratar uma integração.
- [Sniper](https://www.cnj.jus.br/tecnologia-da-informacao-e-comunicacao/justica-4-0/sniper/perguntas-frequentes/), [Renajud](https://www.cnj.jus.br/renajud/) e [Sisbajud](https://www.cnj.jus.br/sistemas/Sisbajud/) são ferramentas judiciais. O login do escritório não confere acesso.
- [Comparativo comercial Astrea e Projuris](https://www.aurum.com.br/blog/astrea-vs-projuris/) usado como referência de funcionalidades. Validar cada necessidade com o escritório.
