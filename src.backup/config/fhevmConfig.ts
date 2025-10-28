/**
 * FHEVM Sepolia 配置
 */

export const FHEVM_SEPOLIA_CONFIG = {
  network: {
    name: "Sepolia Testnet (FHEVM)",
    rpcUrl: "https://sepolia.infura.io/v3/315ccfee841a4ed182723ca5c4b231da",
    chainId: 11155111,
    chainIdHex: "0xaa36a7",
    blockExplorerUrl: "https://sepolia.etherscan.io",
  },

  nativeCurrency: {
    name: "Ethereum",
    symbol: "ETH",
    decimals: 18,
  },
};

export const CURRENT_NETWORK = FHEVM_SEPOLIA_CONFIG.network;

// ✅ 已部署的合约地址
export const CONTRACT_ADDRESS = "0x37B0e198a31a4A5B64A819148E062fF2041b423e";

export const PRIVACY_VOTING_ABI = [
  "function createSurvey(string memory _title, string memory _description, string[] memory _options, uint256 _votingDays, uint256 _revealDays) public returns (uint256)",
  "function castEncryptedVote(uint256 _surveyId, uint256 _optionId, bytes calldata encryptedVote, bytes calldata inputProof) public",
  "function authorizeDecrypter(uint256 _surveyId, address _decrypter) public",
  "function revealResults(uint256 _surveyId, uint256[] calldata _decryptedResults) public",
  "function getSurveyCount() public view returns (uint256)",
  "function getSurvey(uint256 _surveyId) public view returns (uint256 id, string memory title, string memory description, string[] memory options, uint256 createdAt, uint256 votingEndTime, bool active, bool revealed)",
  "function getResults(uint256 _surveyId) public view returns (uint256[] memory)",
  "function hasVoted(uint256 _surveyId, address _voter) public view returns (bool)",
  "function getAuthorizedDecrypters(uint256 _surveyId) public view returns (address[] memory)",
  "event SurveyCreated(uint256 indexed surveyId, string title, uint256 optionCount, uint256 votingEndTime, uint256 revealEndTime, address indexed creator)",
  "event EncryptedVoteCasted(uint256 indexed surveyId, address indexed voter, uint256 timestamp)",
  "event SurveyRevealed(uint256 indexed surveyId, uint256[] decryptedResults, uint256 timestamp)",
  "event DecrypterAuthorized(uint256 indexed surveyId, address indexed decrypter)"
];
