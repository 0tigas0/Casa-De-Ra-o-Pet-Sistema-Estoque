const express = require('express');
const app = express();

app.use(express.json());

// Simulação inicial de produtos
let produtos = [
    { 
        id: 1, 
        nome: 'Teclado Gamer', 
        preco: 250, 
        estoque: 10, 
        minimo: 5, 
        maximo: 50, 
        foto: 'https://via.placeholder.com/150' 
    },
    { 
        id: 2, 
        nome: 'Mouse', 
        preco: 80, 
        estoque: 5, 
        minimo: 2, 
        maximo: 30, 
        foto: 'https://via.placeholder.com/150' 
    }
];

// Rota para listar produtos
app.get('/produtos', (req, res) => {
    res.json(produtos);
});

// Rota para adicionar produto
app.post('/produtos', (req, res) => {
    const novoProduto = { 
        id: produtos.length + 1, 
        ...req.body 
    };
    produtos.push(novoProduto);
    res.status(201).json(novoProduto);
});

// Servidor
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
});