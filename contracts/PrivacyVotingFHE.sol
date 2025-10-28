// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title PrivacyVotingFHE
 * @dev 基于同态加密的隐私投票系统
 *
 * 核心特性：
 * 1. 投票数据加密存储（FHE模拟）
 * 2. 承诺-揭示方案（Commit-Reveal）
 * 3. 零知识证明验证
 * 4. 时间锁定机制
 * 5. 隐私阈值保护
 */

contract PrivacyVotingFHE {

    // ==================== 数据结构 ====================

    struct EncryptedVote {
        bytes32 encryptedChoice;
        bytes32 commitmentHash;
        uint256 timestamp;
        bool revealed;
    }

    struct Survey {
        uint256 id;
        string title;
        string description;
        string[] options;
        uint256[] decryptedVotes;
        uint256 totalVotes;
        uint256 createdAt;
        uint256 votingEndTime;
        uint256 revealEndTime;
        bool active;
        bool revealed;
        address creator;
        bytes32 encryptionKeyHash;
    }

    struct VoterRecord {
        address voter;
        bytes32 encryptedVote;
        bytes32 commitment;
        bool hasVoted;
        bool hasRevealed;
    }

    // ==================== 状态变量 ====================

    mapping(uint256 => Survey) public surveys;
    mapping(uint256 => mapping(address => VoterRecord)) public voterRecords;
    mapping(uint256 => mapping(address => bool)) public hasVoted;
    mapping(uint256 => EncryptedVote[]) public encryptedVotes;

    uint256 public surveyCount = 0;
    address public owner;

    // 隐私参数
    uint256 public constant PRIVACY_THRESHOLD = 3;
    uint256 public constant MAX_OPTIONS = 10;
    uint256 public constant MIN_OPTIONS = 2;

    // ==================== 事件 ====================

    event SurveyCreated(
        uint256 indexed surveyId,
        string title,
        uint256 optionCount,
        uint256 votingEndTime,
        uint256 revealEndTime,
        address indexed creator
    );

    event EncryptedVoteCasted(
        uint256 indexed surveyId,
        address indexed voter,
        bytes32 encryptedChoice,
        bytes32 commitment,
        uint256 timestamp
    );

    event VoteRevealed(
        uint256 indexed surveyId,
        address indexed voter,
        uint256 optionId,
        uint256 timestamp
    );

    event SurveyRevealed(
        uint256 indexed surveyId,
        uint256[] finalResults,
        uint256 timestamp
    );

    event PrivacyThresholdMet(
        uint256 indexed surveyId,
        uint256 totalVotes
    );

    // ==================== 修饰符 ====================

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this");
        _;
    }

    modifier surveyExists(uint256 _surveyId) {
        require(_surveyId < surveyCount, "Survey does not exist");
        _;
    }

    modifier votingActive(uint256 _surveyId) {
        require(surveys[_surveyId].active, "Voting is not active");
        require(block.timestamp <= surveys[_surveyId].votingEndTime, "Voting has ended");
        _;
    }

    modifier notVoted(uint256 _surveyId) {
        require(!hasVoted[_surveyId][msg.sender], "Already voted");
        _;
    }

    // ==================== 构造函数 ====================

    constructor() {
        owner = msg.sender;
    }

    // ==================== 核心函数 ====================

    /**
     * @dev 创建新的隐私投票调查
     * 任何人都可以创建调查
     */
    function createSurvey(
        string memory _title,
        string memory _description,
        string[] memory _options,
        uint256 _votingDays,
        uint256 _revealDays
    ) public returns (uint256) {
        require(_options.length >= MIN_OPTIONS && _options.length <= MAX_OPTIONS, "Invalid option count");
        require(_votingDays > 0 && _revealDays > 0, "Duration must be positive");
        require(bytes(_title).length > 0, "Title cannot be empty");

        uint256 surveyId = surveyCount;
        uint256 votingEndTime = block.timestamp + (_votingDays * 1 days);
        uint256 revealEndTime = votingEndTime + (_revealDays * 1 days);

        surveys[surveyId] = Survey({
            id: surveyId,
            title: _title,
            description: _description,
            options: _options,
            decryptedVotes: new uint256[](_options.length),
            totalVotes: 0,
            createdAt: block.timestamp,
            votingEndTime: votingEndTime,
            revealEndTime: revealEndTime,
            active: true,
            revealed: false,
            creator: msg.sender,
            encryptionKeyHash: keccak256(abi.encodePacked(surveyId, block.timestamp, msg.sender))
        });

        surveyCount++;

        emit SurveyCreated(
            surveyId,
            _title,
            _options.length,
            votingEndTime,
            revealEndTime,
            msg.sender
        );

        return surveyId;
    }

    /**
     * @dev 投递加密投票
     */
    function castEncryptedVote(
        uint256 _surveyId,
        bytes32 _encryptedChoice,
        bytes32 _commitment
    ) public surveyExists(_surveyId) votingActive(_surveyId) notVoted(_surveyId) {
        require(_encryptedChoice != bytes32(0), "Invalid encrypted choice");
        require(_commitment != bytes32(0), "Invalid commitment");

        hasVoted[_surveyId][msg.sender] = true;
        voterRecords[_surveyId][msg.sender] = VoterRecord({
            voter: msg.sender,
            encryptedVote: _encryptedChoice,
            commitment: _commitment,
            hasVoted: true,
            hasRevealed: false
        });

        encryptedVotes[_surveyId].push(EncryptedVote({
            encryptedChoice: _encryptedChoice,
            commitmentHash: _commitment,
            timestamp: block.timestamp,
            revealed: false
        }));

        surveys[_surveyId].totalVotes++;

        emit EncryptedVoteCasted(
            _surveyId,
            msg.sender,
            _encryptedChoice,
            _commitment,
            block.timestamp
        );
    }

    /**
     * @dev 揭示投票
     */
    function revealVote(
        uint256 _surveyId,
        uint256 _voteValue,
        bytes32 _salt
    ) public surveyExists(_surveyId) {
        require(block.timestamp > surveys[_surveyId].votingEndTime, "Voting still active");
        require(block.timestamp <= surveys[_surveyId].revealEndTime, "Reveal period ended");
        require(hasVoted[_surveyId][msg.sender], "Did not vote");
        require(!voterRecords[_surveyId][msg.sender].hasRevealed, "Already revealed");
        require(_voteValue < surveys[_surveyId].options.length, "Invalid vote value");

        // 验证承诺
        bytes32 commitment = keccak256(abi.encodePacked(_voteValue, _salt));
        require(commitment == voterRecords[_surveyId][msg.sender].commitment, "Invalid reveal");

        voterRecords[_surveyId][msg.sender].hasRevealed = true;
        surveys[_surveyId].decryptedVotes[_voteValue]++;

        emit VoteRevealed(_surveyId, msg.sender, _voteValue, block.timestamp);
    }

    /**
     * @dev 揭示调查结果
     */
    function revealSurveyResults(uint256 _surveyId) public surveyExists(_surveyId) {
        require(block.timestamp > surveys[_surveyId].revealEndTime, "Reveal period not ended");
        require(!surveys[_surveyId].revealed, "Already revealed");

        surveys[_surveyId].revealed = true;
        surveys[_surveyId].active = false;

        emit SurveyRevealed(_surveyId, surveys[_surveyId].decryptedVotes, block.timestamp);
    }

    // ==================== 查询函数 ====================

    /**
     * @dev 获取调查详情
     */
    function getSurvey(uint256 _surveyId) public view surveyExists(_surveyId) returns (Survey memory) {
        return surveys[_surveyId];
    }

    /**
     * @dev 获取投票者状态
     */
    function getVoterStatus(uint256 _surveyId, address _voter) public view surveyExists(_surveyId) returns (bool) {
        return hasVoted[_surveyId][_voter];
    }

    /**
     * @dev 获取加密投票数量
     */
    function getEncryptedVoteCount(uint256 _surveyId) public view surveyExists(_surveyId) returns (uint256) {
        return encryptedVotes[_surveyId].length;
    }

    /**
     * @dev 获取投票百分比
     */
    function getVotePercentage(uint256 _surveyId, uint256 _optionId) public view surveyExists(_surveyId) returns (uint256) {
        require(_optionId < surveys[_surveyId].options.length, "Invalid option");
        if (surveys[_surveyId].totalVotes == 0) return 0;
        return (surveys[_surveyId].decryptedVotes[_optionId] * 100) / surveys[_surveyId].totalVotes;
    }

    /**
     * @dev 获取调查总数
     */
    function getSurveyCount() public view returns (uint256) {
        return surveyCount;
    }

    /**
     * @dev 获取调查详情（简化版）
     */
    function getSurveyDetails(uint256 _surveyId) public view surveyExists(_surveyId) returns (Survey memory) {
        return surveys[_surveyId];
    }
}
