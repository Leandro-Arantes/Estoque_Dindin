// Importa os componentes e APIs necessários do React e React Native
import React, { useState, useEffect } from 'react'; // 'useState' para gerenciar o estado e 'useEffect' para efeitos colaterais (como carregar dados)
import {
  StyleSheet,       // Para criar folhas de estilo e separar a aparência da estrutura
  Text,             // Para exibir texto
  View,             // Um contêiner genérico, similar a uma <div> ou um BoxLayout
  TextInput,        // Para entrada de texto do usuário
  TouchableOpacity, // Um componente que responde ao toque com um efeito de opacidade (um botão mais customizável)
  ScrollView,       // Para permitir a rolagem de conteúdo que excede o tamanho da tela
  Modal,            // Para exibir conteúdo sobre a tela principal (similar a um Popup)
  Alert,            // Para exibir um diálogo de alerta nativo do sistema
  StatusBar,        // Para controlar a barra de status do celular (hora, bateria, etc.)
  SafeAreaView      // Garante que o conteúdo não fique sobreposto por notches ou barras do sistema (importante para iOS)
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage'; // Importa o AsyncStorage para salvar dados localmente no dispositivo

// A chave que usaremos para salvar e carregar o estoque no armazenamento do dispositivo
const ESTOQUE_KEY = '@dindin_app_estoque';

// Componente principal do aplicativo
export default function App() {
  // --- Gerenciamento de Estado ---
  // O 'useState' é um "Hook" do React. Ele declara uma variável de estado e uma função para atualizá-la.
  // Sempre que a função de atualização (ex: setEstoque) é chamada, a interface é redesenhada automaticamente.
  
  const [estoque, setEstoque] = useState({}); // 'estoque' guarda nosso objeto de sabores e quantidades. Inicia como um objeto vazio.
  const [modalVisivel, setModalVisivel] = useState(false); // Controla a visibilidade do modal de "Adicionar Sabor".
  const [modalAcao, setModalAcao] = useState({ visivel: false, tipo: null, sabor: null }); // Controla o modal de "Aumentar/Diminuir"
  
  const [nomeSaborInput, setNomeSaborInput] = useState(''); // Armazena o texto do campo "Nome do Sabor"
  const [quantidadeInput, setQuantidadeInput] = useState(''); // Armazena o texto do campo "Quantidade"

  // --- Carregamento e Salvamento de Dados ---
  // O 'useEffect' executa uma função quando o componente é carregado pela primeira vez.
  // O array vazio `[]` no final garante que ele só rode uma vez, como a função `load_estoque` no Kivy.
  useEffect(() => {
    carregarEstoque(); // Chama a função para carregar os dados do dispositivo
  }, []);

  // Função para carregar o estoque do AsyncStorage
  const carregarEstoque = async () => {
    try { // Tenta executar o código
      const estoqueSalvo = await AsyncStorage.getItem(ESTOQUE_KEY); // Pega os dados salvos no dispositivo (retorna uma string JSON)
      if (estoqueSalvo !== null) { // Se houver dados salvos...
        setEstoque(JSON.parse(estoqueSalvo)); // ...converte a string JSON para um objeto e atualiza o estado 'estoque'
      }
    } catch (e) { // Se ocorrer um erro...
      console.error('Falha ao carregar o estoque.', e); // ...exibe o erro no console
    }
  };

  // Função para salvar o estoque no AsyncStorage
  const salvarEstoque = async (novoEstoque) => {
    try { // Tenta executar o código
      const jsonValue = JSON.stringify(novoEstoque); // Converte o objeto do novo estoque para uma string JSON
      await AsyncStorage.setItem(ESTOQUE_KEY, jsonValue); // Salva a string no armazenamento do dispositivo
    } catch (e) { // Se ocorrer um erro...
      console.error('Falha ao salvar o estoque.', e); // ...exibe o erro no console
    }
  };
  
  // --- Funções de Lógica do Aplicativo ---

  // Função para lidar com a adição de um novo sabor
  const handleAdicionarSabor = () => {
    const nome = nomeSaborInput.trim(); // Remove espaços em branco do início e do fim do nome
    const quantidade = parseInt(quantidadeInput, 10); // Converte a quantidade para um número inteiro

    if (!nome) { // Verifica se o nome não está vazio
      Alert.alert('Atenção', 'O nome do sabor não pode ser vazio.'); // Exibe um alerta
      return; // Para a execução da função
    }
    if (isNaN(quantidade) || quantidade < 0) { // Verifica se a quantidade é um número válido e não negativo
      Alert.alert('Atenção', 'A quantidade inicial deve ser um número válido e maior ou igual a zero.');
      return;
    }
    if (estoque[nome]) { // Verifica se o sabor já existe no estoque
      Alert.alert('Atenção', 'Este sabor já existe.');
      return;
    }

    const novoEstoque = { ...estoque, [nome]: quantidade }; // Cria um novo objeto de estoque com o novo sabor
    setEstoque(novoEstoque); // Atualiza o estado, o que faz a tela redesenhar
    salvarEstoque(novoEstoque); // Salva o novo estado no dispositivo

    // Limpa os campos de texto e fecha o modal
    setNomeSaborInput('');
    setQuantidadeInput('');
    setModalVisivel(false);
  };
  
  // Função para lidar com o aumento ou diminuição de quantidade
  const handleAlterarQuantidade = () => {
    const { tipo, sabor } = modalAcao; // Pega o tipo da ação ('aumentar' ou 'diminuir') e o sabor do estado do modal
    const quantidadeAlterar = parseInt(quantidadeInput, 10); // Converte a quantidade digitada para um número

    if (isNaN(quantidadeAlterar) || quantidadeAlterar <= 0) { // Valida a quantidade
      Alert.alert('Atenção', 'Insira uma quantidade numérica válida e maior que zero.');
      return;
    }

    const novoEstoque = { ...estoque }; // Cria uma cópia do estoque atual para modificação

    if (tipo === 'diminuir') { // Se a ação for 'diminuir'
      if (novoEstoque[sabor] < quantidadeAlterar) { // Verifica se há estoque suficiente
        Alert.alert('Atenção', 'Estoque insuficiente!');
        return;
      }
      novoEstoque[sabor] -= quantidadeAlterar; // Diminui a quantidade
    } else { // Se a ação for 'aumentar'
      novoEstoque[sabor] += quantidadeAlterar; // Aumenta a quantidade
    }
    
    setEstoque(novoEstoque); // Atualiza o estado na tela
    salvarEstoque(novoEstoque); // Salva a mudança no dispositivo

    // Limpa o campo de texto e fecha o modal de ação
    setQuantidadeInput('');
    setModalAcao({ visivel: false, tipo: null, sabor: null });
  };


  // Função para remover um sabor (pede confirmação)
  const handleRemoverSabor = (sabor) => {
    // Exibe um alerta de confirmação nativo com dois botões
    Alert.alert(
      'Confirmar Remoção', // Título do alerta
      `Tem certeza que deseja remover o sabor '${sabor}'?`, // Mensagem
      [ // Array de botões
        { text: 'Não, cancelar', style: 'cancel' }, // Botão de cancelar, não faz nada
        { 
          text: 'Sim, remover', 
          onPress: () => { // O que acontece ao pressionar 'Sim'
            const novoEstoque = { ...estoque }; // Cria uma cópia do estoque
            delete novoEstoque[sabor]; // Deleta a propriedade (sabor) do objeto
            setEstoque(novoEstoque); // Atualiza o estado
            salvarEstoque(novoEstoque); // Salva no dispositivo
          },
          style: 'destructive' // Estilo para ações destrutivas (vermelho no iOS)
        }
      ]
    );
  };

  // --- Renderização da Interface Gráfica (UI) ---
  // O que a função do componente retorna é o que será desenhado na tela. É escrito em JSX, que parece HTML.
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Título do Aplicativo */}
      <Text style={styles.titulo}>Estoque Dindins Prontos</Text>

      {/* Botão para abrir o modal de adicionar novo sabor */}
      <TouchableOpacity style={styles.botaoAdicionarSabor} onPress={() => setModalVisivel(true)}>
        <Text style={styles.botaoTexto}>+ Adicionar Novo Sabor</Text>
      </TouchableOpacity>

      {/* Área de rolagem para a lista de sabores */}
      <ScrollView>
        {/* Pega as chaves (nomes dos sabores) do objeto estoque, e para cada uma, renderiza um item na lista */}
        {Object.keys(estoque).sort().map((sabor, index) => (
          // O 'View' abaixo representa uma linha da lista
          <View key={sabor} style={[styles.itemLinha, { backgroundColor: index % 2 === 0 ? '#F0F0F0' : '#E0E0E0' }]}>
            
            {/* View para o texto do sabor e quantidade */}
            <View style={styles.itemInfo}>
              <Text style={styles.itemSabor}>{sabor}</Text>
              <Text style={styles.itemQuantidade}>Estoque: {estoque[sabor]}</Text>
            </View>

            {/* View para os botões de ação */}
            <View style={styles.itemBotoesContainer}>
              <TouchableOpacity 
                style={[styles.botaoAcao, styles.botaoDiminuir]} 
                onPress={() => setModalAcao({ visivel: true, tipo: 'diminuir', sabor: sabor })}
              >
                <Text style={styles.botaoAcaoTexto}>-</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.botaoAcao, styles.botaoAumentar]}
                onPress={() => setModalAcao({ visivel: true, tipo: 'aumentar', sabor: sabor })}
              >
                <Text style={styles.botaoAcaoTexto}>+</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.botaoAcao, styles.botaoRemover]}
                onPress={() => handleRemoverSabor(sabor)}
              >
                <Text style={styles.botaoAcaoTexto}>🗑️</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>

      {/* --- Modais (Popups) --- */}

      {/* Modal para Adicionar Novo Sabor */}
      <Modal visible={modalVisivel} animationType="slide" transparent={true}>
        <View style={styles.modalContainer}>
          <View style={styles.modalConteudo}>
            <Text style={styles.modalTitulo}>Adicionar Novo Sabor</Text>
            <TextInput
              style={styles.input}
              placeholder="Nome do sabor"
              value={nomeSaborInput}
              onChangeText={setNomeSaborInput}
            />
            <TextInput
              style={styles.input}
              placeholder="Quantidade inicial"
              keyboardType="numeric" // Mostra o teclado numérico
              value={quantidadeInput}
              onChangeText={setQuantidadeInput}
            />
            <View style={styles.modalBotoes}>
              <TouchableOpacity style={[styles.botaoModal, styles.botaoCancelar]} onPress={() => setModalVisivel(false)}>
                <Text style={styles.botaoTexto}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.botaoModal, styles.botaoConfirmar]} onPress={handleAdicionarSabor}>
                <Text style={styles.botaoTexto}>Adicionar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal para Aumentar/Diminuir Quantidade */}
      <Modal visible={modalAcao.visivel} animationType="slide" transparent={true}>
        <View style={styles.modalContainer}>
          <View style={styles.modalConteudo}>
            <Text style={styles.modalTitulo}>
              {modalAcao.tipo === 'aumentar' ? 'Aumentar Estoque' : 'Diminuir Estoque'} de {modalAcao.sabor}
            </Text>
            <TextInput
              style={styles.input}
              placeholder="Quantidade"
              keyboardType="numeric"
              value={quantidadeInput}
              onChangeText={setQuantidadeInput}
            />
            <View style={styles.modalBotoes}>
              <TouchableOpacity 
                style={[styles.botaoModal, styles.botaoCancelar]} 
                onPress={() => setModalAcao({ visivel: false, tipo: null, sabor: null })}>
                <Text style={styles.botaoTexto}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.botaoModal, styles.botaoConfirmar]} 
                onPress={handleAlterarQuantidade}>
                <Text style={styles.botaoTexto}>Confirmar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

// --- Folha de Estilos (Aparência do App) ---
// Usar StyleSheet.create é mais performático pois os estilos são processados apenas uma vez.
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#7A8A9E' },
  titulo: { fontSize: 28, fontWeight: 'bold', color: 'white', textAlign: 'center', marginVertical: 20 },
  botaoAdicionarSabor: { backgroundColor: '#66BB6A', padding: 15, borderRadius: 8, marginHorizontal: 20, marginBottom: 20 },
  botaoTexto: { color: 'white', textAlign: 'center', fontSize: 16, fontWeight: 'bold' },
  itemLinha: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 15, borderBottomWidth: 1, borderBottomColor: '#ccc' },
  itemInfo: { flex: 1 },
  itemSabor: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  itemQuantidade: { fontSize: 14, color: '#2E86C1' },
  itemBotoesContainer: { flexDirection: 'row' },
  botaoAcao: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginLeft: 10 },
  botaoAcaoTexto: { color: 'white', fontSize: 20, fontWeight: 'bold' },
  botaoAumentar: { backgroundColor: '#66BB6A' },
  botaoDiminuir: { backgroundColor: '#EF5350' },
  botaoRemover: { backgroundColor: '#B0C4DE' },
  // Estilos do Modal
  modalContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalConteudo: { width: '90%', backgroundColor: 'white', borderRadius: 10, padding: 20, elevation: 5 },
  modalTitulo: { fontSize: 20, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 5, padding: 10, marginBottom: 15, fontSize: 16 },
  modalBotoes: { flexDirection: 'row', justifyContent: 'space-between' },
  botaoModal: { flex: 1, padding: 15, borderRadius: 8, alignItems: 'center' },
  botaoConfirmar: { backgroundColor: '#66BB6A', marginLeft: 5 },
  botaoCancelar: { backgroundColor: '#EF5350', marginRight: 5 },
});
