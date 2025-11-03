// Variáveis globais
let produtos = [];
let produtoEditando = null;
let graficos = {};
let usuarioLogado = null;
let token = null;

// Quando a página carregar
document.addEventListener('DOMContentLoaded', function() {
    verificarLogin();
    configurarFormularios();
    inicializarComponentes();
});

// ==================== SISTEMA DE AUTENTICAÇÃO ====================

// Verificar se usuário está logado
function verificarLogin() {
    const usuarioSalvo = localStorage.getItem('usuarioMultiAco');
    const tokenSalvo = localStorage.getItem('tokenMultiAco');
    
    if (usuarioSalvo && tokenSalvo) {
        usuarioLogado = JSON.parse(usuarioSalvo);
        token = tokenSalvo;
        mostrarSistema();
    } else {
        mostrarLogin();
    }
}

// Mostrar tela de login
function mostrarLogin() {
    document.getElementById('tela-login').style.display = 'flex';
    document.getElementById('tela-cadastro').style.display = 'none';
    document.getElementById('sistema-principal').style.display = 'none';
}

// Mostrar tela de cadastro
function mostrarCadastro() {
    document.getElementById('tela-login').style.display = 'none';
    document.getElementById('tela-cadastro').style.display = 'flex';
    document.getElementById('sistema-principal').style.display = 'none';
}

// Mostrar sistema principal
function mostrarSistema() {
    document.getElementById('tela-login').style.display = 'none';
    document.getElementById('tela-cadastro').style.display = 'none';
    document.getElementById('sistema-principal').style.display = 'block';
    
    // Atualizar informações do usuário
    document.getElementById('usuario-logado').textContent = usuarioLogado.nome;
    document.getElementById('nome-usuario').textContent = usuarioLogado.nome;
    
    // Mostrar/ocultar botão de usuários baseado no tipo
    if (usuarioLogado.tipo === 'admin') {
        document.getElementById('btn-usuarios').style.display = 'block';
    } else {
        document.getElementById('btn-usuarios').style.display = 'none';
    }
    
    // Carregar dados do sistema
    carregarProdutos();
    atualizarWidgetsDashboard();
}

// Fazer login
async function fazerLogin(email, senha) {
    try {
        // Mostrar loading no botão
        const btnLogin = document.querySelector('.btn-login');
        const originalText = btnLogin.innerHTML;
        btnLogin.innerHTML = '⏳ Entrando...';
        btnLogin.disabled = true;

        const response = await fetch('/api/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, senha })
        });

        if (response.ok) {
            const data = await response.json();
            
            // Salvar dados do usuário
            usuarioLogado = data.usuario;
            token = data.token;
            
            localStorage.setItem('usuarioMultiAco', JSON.stringify(usuarioLogado));
            localStorage.setItem('tokenMultiAco', token);
            
            mostrarSistema();
            mostrarToast(`✅ Bem-vindo, ${usuarioLogado.nome}!`, 'success');
        } else {
            const erro = await response.json();
            mostrarToast(`❌ ${erro.error}`, 'error');
        }
    } catch (error) {
        console.error('Erro ao fazer login:', error);
        mostrarToast('❌ Erro ao conectar com o servidor', 'error');
    } finally {
        // Restaurar botão
        const btnLogin = document.querySelector('.btn-login');
        btnLogin.innerHTML = '🚪 Entrar no Sistema';
        btnLogin.disabled = false;
    }
}

// Cadastrar novo usuário
async function cadastrarUsuario(nome, email, senha, tipo) {
    try {
        const response = await fetch('/api/usuarios', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ nome, email, senha, tipo })
        });

        if (response.ok) {
            const data = await response.json();
            mostrarToast('✅ Usuário cadastrado com sucesso!', 'success');
            mostrarLogin();
        } else {
            const erro = await response.json();
            mostrarToast(`❌ ${erro.error}`, 'error');
        }
    } catch (error) {
        console.error('Erro ao cadastrar usuário:', error);
        mostrarToast('❌ Erro ao conectar com o servidor', 'error');
    }
}

// Sair do sistema
function sair() {
    if (confirm('Tem certeza que deseja sair do sistema?')) {
        localStorage.removeItem('usuarioMultiAco');
        localStorage.removeItem('tokenMultiAco');
        usuarioLogado = null;
        token = null;
        mostrarLogin();
        mostrarToast('👋 Até logo!', 'info');
    }
}

// ==================== CONFIGURAÇÃO DE FORMULÁRIOS ====================

function configurarFormularios() {
    // Formulário de login
    document.getElementById('form-login').addEventListener('submit', async function(e) {
        e.preventDefault();
        const email = document.getElementById('email').value;
        const senha = document.getElementById('senha').value;
        await fazerLogin(email, senha);
    });

    // Formulário de cadastro
    document.getElementById('form-cadastro').addEventListener('submit', async function(e) {
        e.preventDefault();
        const nome = document.getElementById('cadastro-nome').value;
        const email = document.getElementById('cadastro-email').value;
        const senha = document.getElementById('cadastro-senha').value;
        const tipo = document.getElementById('cadastro-tipo').value;
        await cadastrarUsuario(nome, email, senha, tipo);
    });

    // Formulário de cadastro de produto
    document.getElementById('form-produto').addEventListener('submit', async function(e) {
        e.preventDefault();
        await cadastrarProduto();
    });

    // Formulário de edição
    document.getElementById('form-editar').addEventListener('submit', async function(e) {
        e.preventDefault();
        await salvarEdicao();
    });
}

// ==================== INICIALIZAÇÃO DE COMPONENTES ====================

function inicializarComponentes() {
    // Configurar validação em tempo real nos formulários
    configurarValidacaoForms();
    
    // Inicializar tooltips
    inicializarTooltips();
}

function configurarValidacaoForms() {
    const inputs = document.querySelectorAll('input[required]');
    inputs.forEach(input => {
        input.addEventListener('blur', function() {
            validarCampo(this);
        });
        
        input.addEventListener('input', function() {
            limparValidacao(this);
        });
    });
}

function validarCampo(campo) {
    const valor = campo.value.trim();
    if (!valor) {
        campo.style.borderColor = '#dc3545';
        campo.parentElement.classList.add('campo-invalido');
    } else {
        campo.style.borderColor = '#28a745';
        campo.parentElement.classList.remove('campo-invalido');
    }
}

function limparValidacao(campo) {
    campo.style.borderColor = '#e9ecef';
    campo.parentElement.classList.remove('campo-invalido');
}

function inicializarTooltips() {
    // Tooltips serão implementados com CSS
}

// ==================== FUNÇÕES PRINCIPAIS DO SISTEMA ====================

// Carregar todos os produtos da API
async function carregarProdutos() {
    try {
        const response = await fetch('/api/produtos');
        produtos = await response.json();
        atualizarDashboard();
        exibirProdutos(produtos);
        carregarAlertas();
        atualizarWidgetsLaterais();
    } catch (error) {
        console.error('Erro ao carregar produtos:', error);
        mostrarToast('❌ Erro ao carregar produtos', 'error');
    }
}

// Carregar alertas de estoque baixo
async function carregarAlertas() {
    try {
        const response = await fetch('/api/alertas');
        const alertas = await response.json();
        exibirAlertas(alertas);
        atualizarWidgetAlerta(alertas);
    } catch (error) {
        console.error('Erro ao carregar alertas:', error);
    }
}

// Atualizar dashboard com estatísticas
function atualizarDashboard() {
    const totalProdutos = produtos.length;
    const produtosAlerta = produtos.filter(p => p.estoque <= p.minimo).length;
    const valorTotal = produtos.reduce((total, produto) => total + (produto.preco * produto.estoque), 0);

    document.getElementById('total-produtos').textContent = totalProdutos;
    document.getElementById('total-alertas').textContent = produtosAlerta;
    document.getElementById('valor-total').textContent = `R$ ${valorTotal.toFixed(2)}`;
    document.getElementById('usuarios-online').textContent = '1'; // Simulado
}

// ==================== ATUALIZAÇÃO DE WIDGETS ====================

function atualizarWidgetsDashboard() {
    // Atualizar widgets do dashboard
    atualizarWidgetsLaterais();
    carregarEstatisticasHoje();
}

function atualizarWidgetsLaterais() {
    // Atualizar estatísticas mini
    const totalProdutos = produtos.length;
    const produtosAlerta = produtos.filter(p => p.estoque <= p.minimo).length;
    
    document.getElementById('total-produtos-mini').textContent = totalProdutos;
    document.getElementById('alertas-mini').textContent = produtosAlerta;
    
    // Atualizar últimos cadastros
    atualizarUltimosCadastros();
}

function atualizarUltimosCadastros() {
    const container = document.getElementById('ultimos-cadastros');
    const ultimosProdutos = produtos.slice(-5).reverse();
    
    if (ultimosProdutos.length === 0) {
        container.innerHTML = '<div class="last-item">Nenhum produto cadastrado</div>';
        return;
    }
    
    container.innerHTML = ultimosProdutos.map(produto => `
        <div class="last-item">
            <strong>${produto.nome}</strong><br>
            <small>Estoque: ${produto.estoque} • R$ ${produto.preco.toFixed(2)}</small>
        </div>
    `).join('');
}

function atualizarWidgetAlerta(alertas) {
    const container = document.getElementById('alertas-rapidos');
    
    if (alertas.length === 0) {
        container.innerHTML = '<div class="quick-alert">✅ Sem alertas</div>';
        return;
    }
    
    const alertasRapidos = alertas.slice(0, 3);
    container.innerHTML = alertasRapidos.map(alerta => `
        <div class="quick-alert" style="background: #fff5f5; border-left: 3px solid #dc3545;">
            ⚠️ <strong>${alerta.nome}</strong><br>
            <small>Estoque: ${alerta.estoque}</small>
        </div>
    `).join('');
}

async function carregarEstatisticasHoje() {
    try {
        // Simular dados do dia
        const response = await fetch('/api/estatisticas/hoje');
        const dados = await response.json();
        
        document.getElementById('vendas-hoje').textContent = dados.vendas || '0';
        document.getElementById('faturamento-hoje').textContent = dados.faturamento ? `R$ ${dados.faturamento.toFixed(2)}` : 'R$ 0,00';
    } catch (error) {
        // Fallback para dados simulados
        document.getElementById('vendas-hoje').textContent = '12';
        document.getElementById('faturamento-hoje').textContent = 'R$ 1.245,50';
    }
}

// ==================== SISTEMA DE CORES PARA ESTOQUE ====================

// Determinar a classe de cor baseado no nível de estoque
function getClasseEstoque(produto) {
    if (produto.estoque <= produto.minimo) {
        return 'estoque-baixo'; // Vermelho
    } else if (produto.estoque <= produto.minimo * 1.5) {
        return 'estoque-medio'; // Amarelo
    } else {
        return 'estoque-ok'; // Verde
    }
}

// Determinar o indicador de cor
function getIndicadorEstoque(produto) {
    if (produto.estoque <= produto.minimo) {
        return '<span class="indicador-estoque indicador-vermelho"></span>';
    } else if (produto.estoque <= produto.minimo * 1.5) {
        return '<span class="indicador-estoque indicador-amarelo"></span>';
    } else {
        return '<span class="indicador-estoque indicador-verde"></span>';
    }
}

// ==================== EXIBIÇÃO DE PRODUTOS ====================

// Exibir produtos na lista
function exibirProdutos(listaProdutos) {
    const container = document.getElementById('lista-produtos');
    
    if (listaProdutos.length === 0) {
        container.innerHTML = '<div class="produto-card" style="text-align: center; color: #6c757d;">Nenhum produto cadastrado</div>';
        return;
    }

    container.innerHTML = listaProdutos.map(produto => {
        const classeEstoque = getClasseEstoque(produto);
        const indicadorEstoque = getIndicadorEstoque(produto);
        
        return `
        <div class="produto-card ${classeEstoque} card-hover">
            <div class="produto-header">
                <img src="${produto.foto || 'https://via.placeholder.com/150/cccccc/ffffff?text=Produto'}" 
                     alt="${produto.nome}" class="produto-foto"
                     onerror="this.src='https://via.placeholder.com/150/cccccc/ffffff?text=Produto'">
                <div class="produto-info">
                    <h3>${produto.nome}</h3>
                    <div class="preco">R$ ${produto.preco.toFixed(2)}</div>
                </div>
            </div>
            
            <div class="produto-estoque">
                ${indicadorEstoque}
                📦 Estoque: ${produto.estoque} unidades
                <br>📊 Mínimo: ${produto.minimo} unidades
                ${produto.estoque <= produto.minimo ? 
                    `<br>⚠️ <strong>ESTOQUE BAIXO!</strong>` : 
                    ''}
            </div>
            
            <div class="produto-acoes">
                <button onclick="editarProduto(${produto.id})" class="btn-secundario">✏️ Editar</button>
                <button onclick="registrarVenda(${produto.id})" class="btn-primario">💰 Vender</button>
                <button onclick="deletarProduto(${produto.id})" class="btn-perigo">🗑️ Deletar</button>
            </div>
        </div>
        `;
    }).join('');
}

// Filtrar produtos por nome
function filtrarProdutos() {
    const termo = document.getElementById('buscar-produto').value.toLowerCase();
    const produtosFiltrados = produtos.filter(produto => 
        produto.nome.toLowerCase().includes(termo)
    );
    exibirProdutos(produtosFiltrados);
}

// ==================== SISTEMA DE GRÁFICOS OTIMIZADO ====================

// ✅ FUNÇÃO INICIALIZADORA DOS GRÁFICOS
function inicializarGraficos() {
    console.log('Chart.js carregado, inicializando gráficos...');
    // Os gráficos serão criados quando a seção for acessada
}

// ✅ CARREGAR PRODUTOS NO SELECT
async function carregarProdutosNoSelect() {
    const produtoSelect = document.getElementById('produtoSelect');
    if (!produtoSelect) {
        console.error('Elemento produtoSelect não encontrado');
        return;
    }

    try {
        const response = await fetch('/api/produtos');
        if (!response.ok) throw new Error('Erro ao carregar produtos');
        
        const produtos = await response.json();

        // Salvar a seleção atual antes de atualizar
        const selecaoAtual = produtoSelect.value;
        
        // Limpar e popular o select
        produtoSelect.innerHTML = '<option value="todos">Todos os Produtos</option>';
        
        produtos.forEach(produto => {
            const option = document.createElement('option');
            option.value = produto.id;
            option.textContent = produto.nome;
            produtoSelect.appendChild(option);
        });
        
        // Restaurar seleção anterior se possível
        if (selecaoAtual && produtos.some(p => p.id == selecaoAtual)) {
            produtoSelect.value = selecaoAtual;
        }
    } catch (erro) {
        console.error("Erro ao carregar produtos no select:", erro);
        produtoSelect.innerHTML = '<option value="todos">Todos os Produtos</option>';
    }
}

// ✅ CARREGAR DADOS PARA GRÁFICOS COM LOADING
async function carregarDadosGraficos() {
    try {
        // Mostrar loading
        toggleLoadingGraficos(true);
        
        // Carregar produtos no select
        await carregarProdutosNoSelect();
        
        const periodo = document.getElementById('periodo').value;
        const produtoSelect = document.getElementById('produtoSelect');
        const produtoId = produtoSelect ? produtoSelect.value : 'todos';
        
        // Buscar dados da API
        const [responseDados, responseEstatisticas] = await Promise.all([
            fetch(`/api/graficos/dados?periodo=${periodo}&produtoId=${produtoId}`),
            fetch(`/api/estatisticas?periodo=${periodo}&produtoId=${produtoId}`)
        ]);

        if (!responseDados.ok || !responseEstatisticas.ok) {
            throw new Error('Erro ao carregar dados dos gráficos');
        }

        const dados = await responseDados.json();
        const estatisticas = await responseEstatisticas.json();
        
        criarGraficos(dados);
        atualizarEstatisticas(estatisticas);
        atualizarInformacoesGraficos(dados);
        
        mostrarToast('📊 Gráficos atualizados com sucesso!', 'success');
        
    } catch (error) {
        console.error('Erro ao carregar dados dos gráficos:', error);
        mostrarToast('❌ Erro ao carregar dados dos gráficos', 'error');
    } finally {
        // Ocultar loading
        toggleLoadingGraficos(false);
    }
}

// ✅ CRIAR GRÁFICOS COM CONFIGURAÇÕES OTIMIZADAS
function criarGraficos(dados) {
    // Destruir gráficos existentes
    Object.values(graficos).forEach(grafico => {
        if (grafico && typeof grafico.destroy === 'function') {
            grafico.destroy();
        }
    });

    // Paleta de cores consistente
    const cores = [
        '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', 
        '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F',
        '#BB8FCE', '#85C1E9', '#F8C471', '#82E0AA'
    ];

    // 1. GRÁFICO DE VENDAS (BARRAS)
    const ctxVendas = document.getElementById('graficoVendas');
    if (ctxVendas) {
        graficos.vendas = new Chart(ctxVendas, {
            type: 'bar',
            data: {
                labels: Object.keys(dados.vendasPorProduto),
                datasets: [{
                    label: 'Quantidade Vendida',
                    data: Object.values(dados.vendasPorProduto),
                    backgroundColor: cores,
                    borderColor: cores.map(cor => cor.replace('0.8', '1')),
                    borderWidth: 2,
                    borderRadius: 8,
                    borderSkipped: false,
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        titleColor: '#ffffff',
                        bodyColor: '#ffffff',
                        borderColor: '#007bff',
                        borderWidth: 1
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: 'rgba(0, 0, 0, 0.1)'
                        },
                        ticks: {
                            color: '#6c757d'
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        },
                        ticks: {
                            color: '#6c757d',
                            maxRotation: 45,
                            minRotation: 45
                        }
                    }
                },
                animation: {
                    duration: 1000,
                    easing: 'easeOutQuart'
                }
            }
        });
    }

    // 2. GRÁFICO DE FATURAMENTO (PIZZA)
    const ctxFaturamento = document.getElementById('graficoFaturamento');
    if (ctxFaturamento) {
        const faturamentoData = Object.values(dados.faturamentoPorProduto);
        const totalFaturamento = faturamentoData.reduce((a, b) => a + b, 0);
        
        graficos.faturamento = new Chart(ctxFaturamento, {
            type: 'doughnut',
            data: {
                labels: Object.keys(dados.faturamentoPorProduto),
                datasets: [{
                    data: faturamentoData,
                    backgroundColor: cores,
                    borderColor: '#ffffff',
                    borderWidth: 3,
                    hoverOffset: 15
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '60%',
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: '#6c757d',
                            padding: 20,
                            usePointStyle: true,
                            pointStyle: 'circle'
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const value = context.raw;
                                const percentage = ((value / totalFaturamento) * 100).toFixed(1);
                                return `${context.label}: R$ ${value.toFixed(2)} (${percentage}%)`;
                            }
                        }
                    }
                },
                animation: {
                    animateScale: true,
                    animateRotate: true
                }
            }
        });

        // Atualizar total de faturamento
        document.getElementById('total-faturamento').textContent = `Total: R$ ${totalFaturamento.toFixed(2)}`;
    }

    // 3. GRÁFICO DE TENDÊNCIA (LINHA)
    const ctxMedia = document.getElementById('graficoMedia');
    if (ctxMedia) {
        const datas = Object.keys(dados.vendasPorData);
        const vendasPorDia = Object.values(dados.vendasPorData);
        const mediaVendas = vendasPorDia.length > 0 ? 
            (vendasPorDia.reduce((a, b) => a + b, 0) / vendasPorDia.length).toFixed(1) : 0;

        graficos.media = new Chart(ctxMedia, {
            type: 'line',
            data: {
                labels: datas.map(data => formatarData(data)),
                datasets: [{
                    label: 'Vendas Diárias',
                    data: vendasPorDia,
                    borderColor: '#007bff',
                    backgroundColor: 'rgba(0, 123, 255, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: '#007bff',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2,
                    pointRadius: 6,
                    pointHoverRadius: 8
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: 'rgba(0, 0, 0, 0.1)'
                        },
                        ticks: {
                            color: '#6c757d'
                        }
                    },
                    x: {
                        grid: {
                            color: 'rgba(0, 0, 0, 0.1)'
                        },
                        ticks: {
                            color: '#6c757d'
                        }
                    }
                },
                interaction: {
                    intersect: false,
                    mode: 'index'
                },
                animation: {
                    duration: 1000,
                    easing: 'easeOutQuart'
                }
            }
        });

        // Atualizar média atual
        document.getElementById('media-atual').textContent = `Média: ${mediaVendas}/dia`;
    }

    // 4. GRÁFICO DE ESTOQUE (RADAR)
    const ctxMovimentacao = document.getElementById('graficoMovimentacao');
    if (ctxMovimentacao && dados.movimentacaoEstoque.length > 0) {
        const produtosComAlerta = dados.movimentacaoEstoque.filter(item => 
            item.estoqueAtual <= item.estoqueMinimo
        ).length;

        graficos.movimentacao = new Chart(ctxMovimentacao, {
            type: 'radar',
            data: {
                labels: dados.movimentacaoEstoque.map(item => 
                    item.nome.length > 15 ? item.nome.substring(0, 15) + '...' : item.nome
                ),
                datasets: [
                    {
                        label: 'Estoque Atual',
                        data: dados.movimentacaoEstoque.map(item => item.estoqueAtual),
                        backgroundColor: 'rgba(54, 162, 235, 0.2)',
                        borderColor: '#36A2EB',
                        borderWidth: 3,
                        pointBackgroundColor: '#36A2EB',
                        pointBorderColor: '#ffffff',
                        pointBorderWidth: 2
                    },
                    {
                        label: 'Estoque Mínimo',
                        data: dados.movimentacaoEstoque.map(item => item.estoqueMinimo),
                        backgroundColor: 'rgba(255, 99, 132, 0.2)',
                        borderColor: '#FF6384',
                        borderWidth: 3,
                        borderDash: [5, 5],
                        pointBackgroundColor: '#FF6384',
                        pointBorderColor: '#ffffff',
                        pointBorderWidth: 2
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    r: {
                        beginAtZero: true,
                        ticks: {
                            color: '#6c757d',
                            backdropColor: 'transparent'
                        },
                        grid: {
                            color: 'rgba(0, 0, 0, 0.1)'
                        },
                        angleLines: {
                            color: 'rgba(0, 0, 0, 0.1)'
                        }
                    }
                },
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: '#6c757d',
                            usePointStyle: true
                        }
                    }
                },
                animation: {
                    duration: 1000,
                    easing: 'easeOutQuart'
                }
            }
        });

        // Atualizar alertas ativos
        document.getElementById('alertas-ativos').textContent = `Alertas: ${produtosComAlerta} produtos`;
    }
}

// ✅ ATUALIZAR INFORMAÇÕES ADICIONAIS DOS GRÁFICOS
function atualizarInformacoesGraficos(dados) {
    // Atualizar legenda do gráfico de vendas
    const legendaVendas = document.getElementById('legenda-vendas');
    if (legendaVendas) {
        const produtos = Object.keys(dados.vendasPorProduto);
        const vendas = Object.values(dados.vendasPorProduto);
        
        if (produtos.length > 0) {
            const cores = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7'];
            legendaVendas.innerHTML = produtos.map((produto, index) => `
                <div class="legenda-item">
                    <span class="legenda-color" style="background-color: ${cores[index % cores.length]}"></span>
                    <span class="legenda-text">${produto}: ${vendas[index]} unidades</span>
                </div>
            `).join('');
        }
    }
}

// ✅ ATUALIZAR ESTATÍSTICAS
function atualizarEstatisticas(estatisticas) {
    document.getElementById('produto-mais-vendido').textContent = estatisticas.produtoMaisVendido || '-';
    document.getElementById('maior-faturamento').textContent = estatisticas.maiorFaturamento || '-';
    document.getElementById('media-diaria').textContent = estatisticas.mediaDiaria ? `${estatisticas.mediaDiaria} un/dia` : '-';
    document.getElementById('produto-parado').textContent = estatisticas.produtoParado || '-';
}

// ✅ ATUALIZAR GRÁFICOS
function atualizarGraficos() {
    carregarDadosGraficos();
}

// ✅ TOGGLE LOADING
function toggleLoadingGraficos(mostrar) {
    const loading = document.getElementById('loading-graficos');
    const container = document.querySelector('.graficos-container');
    
    if (loading && container) {
        if (mostrar) {
            loading.style.display = 'flex';
            container.style.opacity = '0.5';
            container.style.pointerEvents = 'none';
        } else {
            loading.style.display = 'none';
            container.style.opacity = '1';
            container.style.pointerEvents = 'auto';
        }
    }
}

// ✅ FORMATAR DATA
function formatarData(dataStr) {
    const data = new Date(dataStr);
    return data.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}

// ✅ EXPORTAR DADOS
async function exportarDados() {
    const periodo = document.getElementById('periodo').value;
    const produtoSelect = document.getElementById('produtoSelect');
    const produtoId = produtoSelect.value;
    const produtoNome = produtoSelect.options[produtoSelect.selectedIndex].text;
    
    const url = `/api/exportar-vendas?periodo=${periodo}&produtoId=${produtoId}`;
    const dataAtual = new Date().toISOString().split('T')[0];

    try {
        toggleLoadingGraficos(true);
        
        const resposta = await fetch(url);
        if (!resposta.ok) throw new Error("Erro ao exportar");

        const blob = await resposta.blob();
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        const nomeArquivo = `relatorio_vendas_${produtoNome.replace(/\s+/g, '_')}_${dataAtual}.xlsx`;
        link.download = nomeArquivo;
        link.click();

        mostrarToast(`✅ Relatório exportado com sucesso!\nArquivo: ${nomeArquivo}`, 'success');
    } catch (erro) {
        console.error(erro);
        mostrarToast("❌ Erro ao gerar o arquivo Excel. Verifique a conexão com o servidor.", 'error');
    } finally {
        toggleLoadingGraficos(false);
    }
}

// ✅ IMPRIMIR RELATÓRIO
function imprimirRelatorio() {
    window.print();
}

// ==================== EXIBIÇÃO DE ALERTAS ====================

// Exibir alertas de estoque baixo
function exibirAlertas(alertas) {
    const container = document.getElementById('lista-alertas');
    
    if (alertas.length === 0) {
        container.innerHTML = '<div class="alerta-card" style="background: #f0f9ff; border-color: #b3e0ff;">✅ Nenhum alerta de estoque baixo</div>';
        return;
    }

    container.innerHTML = alertas.map(alerta => `
        <div class="alerta-card">
            <div class="info">
                <h4>⚠️ ${alerta.nome}</h4>
                <p>Estoque atual: <strong>${alerta.estoque} unidades</strong></p>
                <p>Estoque mínimo: ${alerta.minimo} unidades</p>
                <p>Preço: R$ ${alerta.preco.toFixed(2)}</p>
            </div>
            <button onclick="editarProduto(${alerta.id})" class="btn-primario">✏️ Repor</button>
        </div>
    `).join('');
}

// ==================== GERENCIAR USUÁRIOS ====================

// Carregar lista de usuários
async function carregarUsuarios() {
    try {
        const response = await fetch('/api/usuarios', {
            headers: {
                'Authorization': token
            }
        });

        if (response.ok) {
            const usuarios = await response.json();
            exibirUsuarios(usuarios);
        } else {
            mostrarToast('❌ Acesso negado para visualizar usuários', 'error');
        }
    } catch (error) {
        console.error('Erro ao carregar usuários:', error);
        mostrarToast('❌ Erro ao carregar usuários', 'error');
    }
}

// Exibir lista de usuários
function exibirUsuarios(usuarios) {
    const container = document.getElementById('lista-usuarios');
    
    if (usuarios.length === 0) {
        container.innerHTML = '<div class="usuario-card">Nenhum usuário cadastrado</div>';
        return;
    }

    container.innerHTML = usuarios.map(usuario => `
        <div class="usuario-card ${usuario.tipo} card-hover">
            <div class="usuario-info-card">
                <h4>${usuario.nome}</h4>
                <div class="email">📧 ${usuario.email}</div>
                <div class="tipo tipo-${usuario.tipo}">
                    ${usuario.tipo === 'admin' ? '👑 Administrador' : '👤 Vendedor'}
                </div>
                <div class="data-criacao">📅 Cadastrado em: ${usuario.dataCriacao}</div>
            </div>
        </div>
    `).join('');
}

// Mostrar cadastro de usuário
function mostrarCadastroUsuario() {
    mostrarCadastro();
}

// ==================== CRUD - CREATE, READ, UPDATE, DELETE ====================

// Cadastrar novo produto
async function cadastrarProduto() {
    const nome = document.getElementById('nome').value;
    const preco = parseFloat(document.getElementById('preco').value);
    const estoque = parseInt(document.getElementById('estoque').value);
    const minimo = parseInt(document.getElementById('minimo').value) || 0;
    const foto = document.getElementById('foto').value || 'https://via.placeholder.com/150/cccccc/ffffff?text=Produto';

    // Validar dados
    if (!nome || isNaN(preco) || isNaN(estoque)) {
        mostrarToast('❌ Por favor, preencha todos os campos obrigatórios corretamente', 'error');
        return;
    }

    const produto = {
        nome,
        preco,
        estoque,
        minimo,
        foto
    };

    try {
        const btnSalvar = document.querySelector('.btn-salvar-produto');
        const originalText = btnSalvar.innerHTML;
        btnSalvar.innerHTML = '⏳ Salvando...';
        btnSalvar.disabled = true;

        const response = await fetch('/api/produtos', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(produto)
        });

        if (response.ok) {
            const novoProduto = await response.json();
            mostrarToast('✅ Produto cadastrado com sucesso!', 'success');
            document.getElementById('form-produto').reset();
            carregarProdutos();
            mostrarSecao('produtos');
        } else {
            const erro = await response.json();
            mostrarToast(`❌ Erro: ${erro.error}`, 'error');
        }
    } catch (error) {
        console.error('Erro ao cadastrar produto:', error);
        mostrarToast('❌ Erro ao cadastrar produto', 'error');
    } finally {
        const btnSalvar = document.querySelector('.btn-salvar-produto');
        btnSalvar.innerHTML = originalText;
        btnSalvar.disabled = false;
    }
}

// Registrar venda de produto
async function registrarVenda(id) {
    const produto = produtos.find(p => p.id === id);
    const quantidade = prompt(`Quantas unidades de ${produto.nome} deseja vender?`, '1');
    
    if (!quantidade || isNaN(quantidade) || parseInt(quantidade) <= 0) {
        mostrarToast('❌ Quantidade inválida', 'error');
        return;
    }
    
    const quantidadeNum = parseInt(quantidade);
    
    if (quantidadeNum > produto.estoque) {
        mostrarToast(`❌ Estoque insuficiente! Disponível: ${produto.estoque} unidades`, 'error');
        return;
    }

    try {
        const response = await fetch('/api/vendas', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                produtoId: id,
                quantidade: quantidadeNum
            })
        });

        if (response.ok) {
            const venda = await response.json();
            mostrarToast(`✅ Venda registrada!\n${quantidadeNum} x ${produto.nome}\nTotal: R$ ${venda.valor.toFixed(2)}`, 'success');
            carregarProdutos();
        } else {
            const erro = await response.json();
            mostrarToast(`❌ Erro: ${erro.error}`, 'error');
        }
    } catch (error) {
        console.error('Erro ao registrar venda:', error);
        mostrarToast('❌ Erro ao registrar venda', 'error');
    }
}

// Editar produto - Abrir modal
async function editarProduto(id) {
    try {
        const response = await fetch(`/api/produtos/${id}`);
        const produto = await response.json();
        
        // Preencher formulário de edição
        document.getElementById('editar-id').value = produto.id;
        document.getElementById('editar-nome').value = produto.nome;
        document.getElementById('editar-preco').value = produto.preco;
        document.getElementById('editar-estoque').value = produto.estoque;
        document.getElementById('editar-minimo').value = produto.minimo;
        document.getElementById('editar-foto').value = produto.foto || '';
        
        // Mostrar modal
        document.getElementById('modal-editar').style.display = 'block';
        produtoEditando = produto;
        
    } catch (error) {
        console.error('Erro ao carregar produto para edição:', error);
        mostrarToast('❌ Erro ao carregar produto', 'error');
    }
}

// Salvar edição do produto
async function salvarEdicao() {
    const id = document.getElementById('editar-id').value;
    const produto = {
        nome: document.getElementById('editar-nome').value,
        preco: parseFloat(document.getElementById('editar-preco').value),
        estoque: parseInt(document.getElementById('editar-estoque').value),
        minimo: parseInt(document.getElementById('editar-minimo').value),
        foto: document.getElementById('editar-foto').value || 'https://via.placeholder.com/150/cccccc/ffffff?text=Produto'
    };

    try {
        const response = await fetch(`/api/produtos/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(produto)
        });

        if (response.ok) {
            mostrarToast('✅ Produto atualizado com sucesso!', 'success');
            fecharModal();
            carregarProdutos();
        } else {
            const erro = await response.json();
            mostrarToast(`❌ Erro: ${erro.error}`, 'error');
        }
    } catch (error) {
        console.error('Erro ao atualizar produto:', error);
        mostrarToast('❌ Erro ao atualizar produto', 'error');
    }
}

// Deletar produto
async function deletarProduto(id) {
    const produto = produtos.find(p => p.id === id);
    
    if (!confirm(`Tem certeza que deseja deletar o produto "${produto.nome}"?`)) {
        return;
    }

    try {
        const response = await fetch(`/api/produtos/${id}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            mostrarToast('✅ Produto deletado com sucesso!', 'success');
            carregarProdutos();
        } else {
            const erro = await response.json();
            mostrarToast(`❌ Erro: ${erro.error}`, 'error');
        }
    } catch (error) {
        console.error('Erro ao deletar produto:', error);
        mostrarToast('❌ Erro ao deletar produto', 'error');
    }
}

// ==================== FUNÇÕES AUXILIARES DO DASHBOARD ====================

function registrarVendaRapida() {
    mostrarSecao('produtos');
    mostrarToast('Selecione um produto para registrar venda rápida', 'info');
}

function gerarRelatorio() {
    mostrarSecao('graficos');
    mostrarToast('Gerando relatório completo...', 'info');
}

function verEstoqueCritico() {
    mostrarSecao('alertas');
    mostrarToast('Mostrando produtos com estoque crítico', 'warning');
}

// ==================== SISTEMA DE NOTIFICAÇÕES ====================

function mostrarToast(mensagem, tipo = 'info') {
    const toastContainer = document.getElementById('toast-container');
    if (!toastContainer) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${tipo}`;
    toast.innerHTML = `
        <span class="toast-icon">${getIconeToast(tipo)}</span>
        <span class="toast-message">${mensagem}</span>
        <button class="toast-close" onclick="this.parentElement.remove()">×</button>
    `;
    
    toastContainer.appendChild(toast);
    
    // Auto-remove após 5 segundos
    setTimeout(() => {
        if (toast.parentElement) {
            toast.remove();
        }
    }, 5000);
}

function getIconeToast(tipo) {
    const icones = {
        'success': '✅',
        'error': '❌',
        'warning': '⚠️',
        'info': 'ℹ️'
    };
    return icones[tipo] || 'ℹ️';
}

// ==================== NAVEGAÇÃO E MODAL ====================

// Mostrar seção específica
function mostrarSecao(secao) {
    // Esconder todas as seções
    document.querySelectorAll('.secao').forEach(sec => {
        sec.classList.remove('ativa');
    });
    
    // Mostrar seção selecionada
    document.getElementById(secao).classList.add('ativa');
    
    // Atualizar menu
    document.querySelectorAll('.menu button').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Encontrar o botão correto no menu
    const botaoMenu = Array.from(document.querySelectorAll('.menu button')).find(btn => 
        btn.getAttribute('onclick')?.includes(secao)
    );
    
    if (botaoMenu) {
        botaoMenu.classList.add('active');
    }
    
    // Carregar dados se necessário
    if (secao === 'alertas') {
        carregarAlertas();
    } else if (secao === 'graficos') {
        if (typeof Chart === 'undefined') {
            carregarChartJS().then(() => {
                carregarDadosGraficos();
            });
        } else {
            carregarDadosGraficos();
        }
    } else if (secao === 'usuarios') {
        carregarUsuarios();
    } else if (secao === 'dashboard') {
        atualizarWidgetsDashboard();
    }
}

// Carregar Chart.js dinamicamente
async function carregarChartJS() {
    return new Promise((resolve, reject) => {
        if (typeof Chart !== 'undefined') {
            resolve();
            return;
        }
        
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/chart.js';
        script.onload = resolve;
        script.onerror = reject;
        document.head.appendChild(script);
    });
}

// Fechar modal
function fecharModal() {
    document.getElementById('modal-editar').style.display = 'none';
    produtoEditando = null;
}

// Fechar modal clicando fora
window.onclick = function(event) {
    const modal = document.getElementById('modal-editar');
    if (event.target === modal) {
        fecharModal();
    }
}

// ==================== SISTEMA DE RECONHECIMENTO AUTOMÁTICO POR IMAGEM ====================

// Variáveis para o sistema de upload
let produtosDetectados = [];

// Inicializar sistema de upload quando a página carregar
document.addEventListener('DOMContentLoaded', function() {
    inicializarSistemaUpload();
});

function inicializarSistemaUpload() {
    const uploadArea = document.getElementById('upload-area');
    const fileInput = document.getElementById('file-input');
    
    if (!uploadArea) return; // Segurança se o elemento não existir
    
    // Configurar drag and drop
    uploadArea.addEventListener('dragover', function(e) {
        e.preventDefault();
        uploadArea.classList.add('drag-over');
    });
    
    uploadArea.addEventListener('dragleave', function() {
        uploadArea.classList.remove('drag-over');
    });
    
    uploadArea.addEventListener('drop', function(e) {
        e.preventDefault();
        uploadArea.classList.remove('drag-over');
        
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            processarImagem(files[0]);
        }
    });
    
    // Configurar clique na área de upload
    uploadArea.addEventListener('click', function() {
        fileInput.click();
    });
}

// Processar imagem selecionada
function processarImagem(file) {
    if (!file || !file.type.startsWith('image/')) {
        mostrarToast('❌ Por favor, selecione um arquivo de imagem válido', 'error');
        return;
    }
    
    // Mostrar loading
    document.getElementById('upload-loading').style.display = 'flex';
    document.getElementById('upload-area').style.display = 'none';
    
    // Simular processamento (em um sistema real, aqui seria a integração com API de reconhecimento)
    setTimeout(() => {
        // Criar URL para pré-visualização
        const reader = new FileReader();
        reader.onload = function(e) {
            // Simular detecção de produtos (em produção, usar API de visão computacional)
            simularDetecaoProdutos(file.name);
            
            // Mostrar pré-visualização
            document.getElementById('preview-image').src = e.target.result;
            document.getElementById('upload-preview').style.display = 'block';
            document.getElementById('upload-loading').style.display = 'none';
        };
        reader.readAsDataURL(file);
    }, 2000);
}

// Simular detecção de produtos (substituir por API real)
function simularDetecaoProdutos(nomeArquivo) {
    // Produtos simulados baseados no nome do arquivo
    const produtosSimulados = [
        { nome: "Parafuso Sextavado 10mm", confianca: 0.95 },
        { nome: "Porca Zincada 10mm", confianca: 0.92 },
        { nome: "Arruela Plana 10mm", confianca: 0.88 },
        { nome: "Chapa de Aço 2mm", confianca: 0.85 },
        { nome: "Barra Redonda 20mm", confianca: 0.82 }
    ];
    
    produtosDetectados = produtosSimulados;
    exibirProdutosDetectados();
}

// Exibir produtos detectados na interface
function exibirProdutosDetectados() {
    const container = document.getElementById('produtos-detectados');
    
    if (!container) return;
    
    if (produtosDetectados.length === 0) {
        container.innerHTML = '<div class="produto-detectado">Nenhum produto detectado na imagem</div>';
        document.getElementById('btn-cadastrar-auto').style.display = 'none';
        return;
    }
    
    container.innerHTML = produtosDetectados.map(produto => `
        <div class="produto-detectado">
            <span class="nome">${produto.nome}</span>
            <span class="status">✅ Detectado (${Math.round(produto.confianca * 100)}%)</span>
        </div>
    `).join('');
    
    document.getElementById('btn-cadastrar-auto').style.display = 'block';
}

// Cadastrar produtos detectados automaticamente
async function cadastrarProdutosAutomaticos() {
    if (produtosDetectados.length === 0) {
        mostrarToast('❌ Nenhum produto para cadastrar', 'error');
        return;
    }
    
    const btnCadastrar = document.getElementById('btn-cadastrar-auto');
    const originalText = btnCadastrar.innerHTML;
    btnCadastrar.innerHTML = '⏳ Cadastrando...';
    btnCadastrar.disabled = true;
    
    try {
        let cadastrosSucesso = 0;
        let cadastrosErro = 0;
        
        // Cadastrar cada produto detectado
        for (const produto of produtosDetectados) {
            try {
                const produtoParaCadastrar = {
                    nome: produto.nome,
                    preco: gerarPrecoAleatorio(), // Preço aleatório entre 1-100
                    estoque: Math.floor(Math.random() * 50) + 10, // Estoque entre 10-60
                    minimo: 5, // Estoque mínimo fixo em 5
                    foto: '' // Imagem em branco como solicitado
                };
                
                const response = await fetch('/api/produtos', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(produtoParaCadastrar)
                });
                
                if (response.ok) {
                    cadastrosSucesso++;
                    mostrarToast(`✅ ${produto.nome} cadastrado com sucesso!`, 'success');
                } else {
                    cadastrosErro++;
                    console.error(`Erro ao cadastrar ${produto.nome}`);
                }
                
                // Pequeno delay entre cadastros
                await new Promise(resolve => setTimeout(resolve, 500));
                
            } catch (error) {
                cadastrosErro++;
                console.error(`Erro ao cadastrar ${produto.nome}:`, error);
            }
        }
        
        // Mostrar resumo
        if (cadastrosSucesso > 0) {
            mostrarToast(`✅ ${cadastrosSucesso} produtos cadastrados automaticamente!`, 'success');
            // Recarregar lista de produtos
            carregarProdutos();
            // Limpar upload
            limparUpload();
        }
        
        if (cadastrosErro > 0) {
            mostrarToast(`⚠️ ${cadastrosErro} produtos não puderam ser cadastrados`, 'warning');
        }
        
    } catch (error) {
        console.error('Erro no cadastro automático:', error);
        mostrarToast('❌ Erro ao cadastrar produtos automaticamente', 'error');
    } finally {
        btnCadastrar.innerHTML = originalText;
        btnCadastrar.disabled = false;
    }
}

// Gerar preço aleatório entre 1.00 e 100.00
function gerarPrecoAleatorio() {
    return parseFloat((Math.random() * 99 + 1).toFixed(2));
}

// Limpar área de upload
function limparUpload() {
    document.getElementById('upload-preview').style.display = 'none';
    document.getElementById('upload-area').style.display = 'block';
    document.getElementById('file-input').value = '';
    produtosDetectados = [];
}

// ==================== INICIALIZAÇÃO ====================

// Configurar tecla ESC para fechar modal
document.addEventListener('keydown', function(event) {
    if (event.key === 'Escape') {
        fecharModal();
    }
});