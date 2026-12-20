/*
  Criado em: 02/07/2026
  Atualizado em: 19/12/2026
  Autor: Jimi
  Arquivo: mathjax-config.js – Configuração global do MathJax (v3) para Física e Matemática
  Versão: 2.0
*/

window.MathJax = {
  loader: {
    load: ['[tex]/physics']
  },
  tex: {
    packages: { '[+]': ['physics'] },
    inlineMath: [['$', '$'], ['\\(', '\\)']],
    displayMath: [['$$', '$$'], ['\\[', '\\]']],
    processEscapes: true,
    tags: 'ams',
    macros: {
      // Adicione atalhos recorrentes aqui, por exemplo:
      // R: '\\mathbb{R}',
      // H: '\\mathcal{H}'
    }
  },
  svg: {
    fontCache: 'global'
  }
};