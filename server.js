const express = require('express');
const app = express();
const PORT = 3000;
const path = require('path');
const fs = require('fs');

// Caminho para os arquivos JSON
const fiadosFilePath = path.join(__dirname, 'fiados.json');  // Novo arquivo de fiados
const produtosFilePath = path.join(__dirname, 'produtos.json');
const usuariosFilePath = path.join(__dirname, 'usuarios.json');
const historicoVendasFilePath = path.join(__dirname, 'historicoVendas.json');

// Função para ler dados de um arquivo JSON
function lerArquivoJson(caminho) {
    return new Promise((resolve, reject) => {
        fs.readFile(caminho, 'utf8', (err, data) => {
            if (err) {
                return reject(err);
            }
            try {
                const json = JSON.parse(data);
                resolve(json);
            } catch (parseErr) {
                reject(parseErr);
            }
        });
    });
}

// Função para escrever dados em um arquivo JSON
function escreverArquivoJson(caminho, dados) {
    return new Promise((resolve, reject) => {
        fs.writeFile(caminho, JSON.stringify(dados, null, 2), 'utf8', (err) => {
            if (err) {
                return reject(err);
            }
            resolve();
        });
    });
}

// Função para carregar dados de arquivos JSON
function carregarDados(arquivo) {
    try {
        const dados = fs.readFileSync(arquivo);
        return JSON.parse(dados);
    } catch (error) {
        return []; // Caso não encontre o arquivo ou ocorra um erro, retorna um array vazio
    }
}

// Carregar dados de fiados, produtos, usuários e histórico de vendas
let fiados = carregarDados(fiadosFilePath);
let produtos = carregarDados(produtosFilePath);
let usuarios = carregarDados(usuariosFilePath);
let historicoVendas = carregarDados(historicoVendasFilePath);

// Configurar o Express
app.use(express.json());
app.use(express.static('public'));

// ==================== SISTEMA DE USUÁRIOS ====================

// Middleware para verificar autenticação
function verificarAuth(req, res, next) {
    if (process.env.NODE_ENV !== 'production') {
        req.usuario = usuarios[0]; // Usar admin como padrão
        return next();
    }

    const token = req.headers.authorization;

    if (!token) {
        return res.status(401).json({ error: 'Acesso não autorizado' });
    }

    const usuario = usuarios.find(u => u.id === parseInt(token));
    if (!usuario) {
        return res.status(401).json({ error: 'Token inválido' });
    }

    req.usuario = usuario;
    next();
}

// Função para salvar dados no arquivo JSON
function salvarDados(arquivo, dados) {
    fs.writeFileSync(arquivo, JSON.stringify(dados, null, 2));
}

// 1. ROTA DE LOGIN
app.post('/api/login', (req, res) => {
    const { email, senha } = req.body;

    const usuario = usuarios.find(u => u.email === email && u.senha === senha);

    if (!usuario) {
        return res.status(401).json({ error: 'Email ou senha incorretos' });
    }

    res.json({
        message: 'Login realizado com sucesso!',
        usuario: {
            id: usuario.id,
            nome: usuario.nome,
            email: usuario.email,
            tipo: usuario.tipo
        },
        token: usuario.id.toString()
    });
});

// 2. ROTA DE CADASTRO DE USUÁRIO
app.post('/api/usuarios', (req, res) => {
    const { nome, email, senha, tipo } = req.body;

    if (!nome || !email || !senha) {
        return res.status(400).json({ error: 'Nome, email e senha são obrigatórios' });
    }

    if (usuarios.find(u => u.email === email)) {
        return res.status(400).json({ error: 'Email já cadastrado' });
    }

    const novoUsuario = {
        id: usuarios.length > 0 ? Math.max(...usuarios.map(u => u.id)) + 1 : 1,
        nome,
        email,
        senha,
        tipo: tipo || 'vendedor',
        dataCriacao: new Date().toISOString().split('T')[0]
    };

    usuarios.push(novoUsuario);
    salvarDados(usuariosFilePath, usuarios); // Salvar usuário no arquivo JSON
    res.status(201).json({
        message: 'Usuário cadastrado com sucesso!',
        usuario: {
            id: novoUsuario.id,
            nome: novoUsuario.nome,
            email: novoUsuario.email,
            tipo: novoUsuario.tipo
        }
    });
});

// 3. ROTA PARA LISTAR USUÁRIOS (apenas admin)
app.get('/api/usuarios', verificarAuth, (req, res) => {
    if (req.usuario.tipo !== 'admin') {
        return res.status(403).json({ error: 'Acesso negado' });
    }

    const usuariosSemSenha = usuarios.map(u => ({
        id: u.id,
        nome: u.nome,
        email: u.email,
        tipo: u.tipo,
        dataCriacao: u.dataCriacao
    }));

    res.json(usuariosSemSenha);
});

// ==================== FIADOS ====================

// 4. LISTAR TODOS OS FIADOS
app.get('/api/fiados', (req, res) => {
    res.json(fiados);
});

// 5. ADICIONAR NOVO FIADO
app.post('/api/fiados', (req, res) => {
    const { nomeCliente, numeroCliente, dataCompra, dataPagamento, valor, tipoPagamento } = req.body;

    if (!nomeCliente || !numeroCliente || !dataCompra || !valor) {
        return res.status(400).json({ error: 'Todos os campos são obrigatórios.' });
    }

    const novoFiado = {
        id: fiados.length > 0 ? Math.max(...fiados.map(f => f.id)) + 1 : 1,
        nomeCliente,
        numeroCliente,
        dataCompra,
        dataPagamento,
        valor,
        tipoPagamento: tipoPagamento || 'Não especificado',
    };

    fiados.push(novoFiado);
    escreverArquivoJson(fiadosFilePath, fiados);
    res.status(201).json({
        message: 'Fiado registrado com sucesso!',
        fiado: novoFiado
    });
});

// ==================== PRODUTOS ====================

// 6. LISTAR TODOS OS PRODUTOS
app.get('/api/produtos', (req, res) => {
    res.json(produtos);
});

// 7. BUSCAR PRODUTO POR ID
app.get('/api/produtos/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const produto = produtos.find(p => p.id === id);

    if (!produto) {
        return res.status(404).json({ error: 'Produto não encontrado' });
    }

    res.json(produto);
});

// 8. CADASTRAR NOVO PRODUTO
app.post('/api/produtos', (req, res) => {
    const { nome, preco, estoque, minimo, foto } = req.body;

    if (!nome || !preco || estoque === undefined) {
        return res.status(400).json({ error: 'Nome, preço e estoque são obrigatórios' });
    }

    const novoProduto = {
        id: produtos.length > 0 ? Math.max(...produtos.map(p => p.id)) + 1 : 1,
        nome,
        preco: parseFloat(preco),
        estoque: parseInt(estoque),
        minimo: minimo || 0,
        foto: foto || '/fotos/produto-padrao.jpg'
    };

    produtos.push(novoProduto);
    salvarDados(produtosFilePath, produtos);
    res.status(201).json({
        message: 'Produto cadastrado com sucesso!',
        produto: novoProduto
    });
});

// 9. EDITAR PRODUTO EXISTENTE
app.put('/api/produtos/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const produtoIndex = produtos.findIndex(p => p.id === id);

    if (produtoIndex === -1) {
        return res.status(404).json({ error: 'Produto não encontrado' });
    }

    const { nome, preco, estoque, minimo, foto } = req.body;

    produtos[produtoIndex] = {
        ...produtos[produtoIndex],
        nome: nome || produtos[produtoIndex].nome,
        preco: preco ? parseFloat(preco) : produtos[produtoIndex].preco,
        estoque: estoque !== undefined ? parseInt(estoque) : produtos[produtoIndex].estoque,
        minimo: minimo !== undefined ? parseInt(minimo) : produtos[produtoIndex].minimo,
        foto: foto || produtos[produtoIndex].foto
    };

    salvarDados(produtosFilePath, produtos);
    res.json({
        message: 'Produto atualizado com sucesso!',
        produto: produtos[produtoIndex]
    });
});

// 10. DELETAR PRODUTO
app.delete('/api/produtos/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const produtoIndex = produtos.findIndex(p => p.id === id);

    if (produtoIndex === -1) {
        return res.status(404).json({ error: 'Produto não encontrado' });
    }

    const produtoDeletado = produtos.splice(produtoIndex, 1);
    salvarDados(produtosFilePath, produtos);
    res.json({
        message: 'Produto deletado com sucesso!',
        produto: produtoDeletado[0]
    });
});

// 11. ALERTAS DE ESTOQUE BAIXO
app.get('/api/alertas', (req, res) => {
    const produtosAlerta = produtos.filter(p => p.estoque <= p.minimo);
    res.json(produtosAlerta);
});

// 12. REGISTRAR VENDA
app.post('/api/vendas', (req, res) => {
    const { produtoId, quantidade } = req.body;
    const produto = produtos.find(p => p.id === produtoId);

    if (!produto) {
        return res.status(404).json({ error: 'Produto não encontrado' });
    }

    if (produto.estoque < quantidade) {
        return res.status(400).json({ error: 'Estoque insuficiente' });
    }

    produto.estoque -= quantidade;
    const novaVenda = {
        id: historicoVendas.length + 1,
        produtoId,
        quantidade,
        data: new Date().toISOString().split('T')[0],
        valor: produto.preco * quantidade
    };

    historicoVendas.push(novaVenda);
    salvarDados(historicoVendasFilePath, historicoVendas);
    salvarDados(produtosFilePath, produtos);

    res.status(201).json(novaVenda);
});

// 13. DADOS PARA GRÁFICOS - VERSÃO CORRIGIDA
app.get('/api/graficos/dados', (req, res) => {
    const periodo = parseInt(req.query.periodo) || 30;
    const produtoId = req.query.produtoId;

    const dataLimite = new Date();
    dataLimite.setDate(dataLimite.getDate() - periodo);

    let vendasPeriodo = historicoVendas.filter(venda => new Date(venda.data) >= dataLimite);

    // ✅ FILTRAR POR PRODUTO SE ESPECIFICADO
    if (produtoId && produtoId !== "todos") {
        vendasPeriodo = vendasPeriodo.filter(v => v.produtoId == produtoId);
    }

    // ✅ ESTRUTURA DE DADOS CORRETA PARA OS GRÁFICOS
    const vendasPorProduto = {};
    const faturamentoPorProduto = {};
    const vendasPorData = {};
    const movimentacaoEstoque = [];

    vendasPeriodo.forEach(venda => {
        const produto = produtos.find(p => p.id === venda.produtoId);
        if (!produto) return;

        // Vendas por produto
        vendasPorProduto[produto.nome] = (vendasPorProduto[produto.nome] || 0) + venda.quantidade;
        
        // Faturamento por produto
        faturamentoPorProduto[produto.nome] = (faturamentoPorProduto[produto.nome] || 0) + venda.valor;
        
        // Vendas por data
        vendasPorData[venda.data] = (vendasPorData[venda.data] || 0) + venda.quantidade;
    });

    // Movimentação de estoque (apenas produtos relevantes)
    const produtosRelevantes = produtoId && produtoId !== "todos" 
        ? produtos.filter(p => p.id == produtoId)
        : produtos;

    produtosRelevantes.forEach(produto => {
        movimentacaoEstoque.push({
            nome: produto.nome,
            estoqueAtual: produto.estoque,
            estoqueMinimo: produto.minimo
        });
    });

    res.json({
        vendasPorProduto,
        faturamentoPorProduto,
        vendasPorData,
        movimentacaoEstoque
    });
});

// ✅ ADICIONE ESTA NOVA ROTA PARA ESTATÍSTICAS
app.get('/api/estatisticas', (req, res) => {
    const periodo = parseInt(req.query.periodo) || 30;
    const produtoId = req.query.produtoId;

    const dataLimite = new Date();
    dataLimite.setDate(dataLimite.getDate() - periodo);

    let vendasPeriodo = historicoVendas.filter(venda => new Date(venda.data) >= dataLimite);

    if (produtoId && produtoId !== "todos") {
        vendasPeriodo = vendasPeriodo.filter(v => v.produtoId == produtoId);
    }

    // Calcular estatísticas
    let produtoMaisVendido = '-';
    let maiorFaturamento = '-';
    let produtoParado = '-';
    
    if (vendasPeriodo.length > 0) {
        // Produto mais vendido
        const vendasPorProduto = {};
        vendasPeriodo.forEach(venda => {
            const produto = produtos.find(p => p.id === venda.produtoId);
            if (produto) {
                vendasPorProduto[produto.nome] = (vendasPorProduto[produto.nome] || 0) + venda.quantidade;
            }
        });
        
        if (Object.keys(vendasPorProduto).length > 0) {
            produtoMaisVendido = Object.keys(vendasPorProduto).reduce((a, b) => 
                vendasPorProduto[a] > vendasPorProduto[b] ? a : b
            );
        }

        // Maior faturamento
        const faturamentoPorProduto = {};
        vendasPeriodo.forEach(venda => {
            const produto = produtos.find(p => p.id === venda.produtoId);
            if (produto) {
                faturamentoPorProduto[produto.nome] = (faturamentoPorProduto[produto.nome] || 0) + venda.valor;
            }
        });
        
        if (Object.keys(faturamentoPorProduto).length > 0) {
            const produtoMaiorFaturamento = Object.keys(faturamentoPorProduto).reduce((a, b) => 
                faturamentoPorProduto[a] > faturamentoPorProduto[b] ? a : b
            );
            maiorFaturamento = `${produtoMaiorFaturamento} (R$ ${faturamentoPorProduto[produtoMaiorFaturamento].toFixed(2)})`;
        }

        // Produto parado (sem vendas no período)
        const produtosComVenda = [...new Set(vendasPeriodo.map(v => v.produtoId))];
        const produtosParados = produtos.filter(p => !produtosComVenda.includes(p.id));
        produtoParado = produtosParados.length > 0 ? produtosParados[0].nome : 'Nenhum';
    }

    const mediaDiaria = vendasPeriodo.length > 0 
        ? (vendasPeriodo.reduce((acc, v) => acc + v.quantidade, 0) / periodo).toFixed(1)
        : '0';

    res.json({
        produtoMaisVendido,
        maiorFaturamento,
        mediaDiaria,
        produtoParado
    });
});

// ==================== EXPORTAR DADOS DE VENDAS PARA EXCEL (ATUALIZADO) ====================
const ExcelJS = require('exceljs');

app.get('/api/exportar-vendas', async (req, res) => {
    try {
        const { periodo, produtoId } = req.query;
        const dias = parseInt(periodo) || 30;

        const dataLimite = new Date();
        dataLimite.setDate(dataLimite.getDate() - dias);

        let vendasFiltradas = historicoVendas.filter(v => new Date(v.data) >= dataLimite);

        if (produtoId && produtoId !== "todos") {
            vendasFiltradas = vendasFiltradas.filter(v => v.produtoId == produtoId);
        }

        const nomeProduto = produtoId && produtoId !== "todos"
            ? (produtos.find(p => p.id == produtoId)?.nome || "Produto_Desconhecido")
            : "Todos_Produtos";

        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Relatório de Vendas');

        worksheet.columns = [
            { header: 'ID', key: 'id', width: 10 },
            { header: 'Produto', key: 'produto', width: 30 },
            { header: 'Quantidade', key: 'quantidade', width: 15 },
            { header: 'Valor Unitário (R$)', key: 'preco', width: 20 },
            { header: 'Valor Total (R$)', key: 'valor', width: 20 },
            { header: 'Data', key: 'data', width: 20 }
        ];

        vendasFiltradas.forEach(venda => {
            const produto = produtos.find(p => p.id === venda.produtoId);
            worksheet.addRow({
                id: venda.id,
                produto: produto ? produto.nome : `Produto ID ${venda.produtoId}`,
                quantidade: venda.quantidade,
                preco: produto ? produto.preco.toFixed(2) : "-",
                valor: venda.valor.toFixed(2),
                data: venda.data
            });
        });

        const totalGeral = vendasFiltradas.reduce((acc, v) => acc + v.valor, 0);
        worksheet.addRow({});
        worksheet.addRow({ produto: 'TOTAL GERAL (R$):', valor: totalGeral.toFixed(2) });

        worksheet.getRow(1).eachCell(cell => {
            cell.font = { bold: true };
            cell.alignment = { horizontal: 'center' };
            cell.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FFD3D3D3' }
            };
        });

        const dataAtual = new Date().toISOString().split('T')[0];
        const nomeArquivo = `relatorio_vendas_${nomeProduto.replace(/\s+/g, '_')}_${dataAtual}.xlsx`;

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename="${nomeArquivo}"`);

        await workbook.xlsx.write(res);
        res.end();

    } catch (err) {
        console.error('❌ Erro ao exportar vendas:', err);
        res.status(500).json({ error: 'Erro ao gerar o arquivo Excel.' });
    }
});

// ==================== INICIAR SERVIDOR ====================
app.listen(PORT, () => {
    console.log('=================================');
    console.log('🚀 SISTEMA DE ESTOQUE RODANDO!');
    console.log(`📱 Backend: http://localhost:${PORT}/api`);
    console.log(`🌐 Frontend: http://localhost:${PORT}`);
    console.log('=================================');
    console.log('👤 Usuários para teste:');
    console.log('   • admin@multiaco.com / 123456 (Admin)');
    console.log('   • vendedor@multiaco.com / 123456 (Vendedor)');
    console.log('=================================');
});