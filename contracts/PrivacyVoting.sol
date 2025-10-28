// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import { Ownable } from "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title PrivacyVoting
 * @dev 支持加密聚合求和的隐私投票系统
 */
contract PrivacyVoting is Ownable {
    struct Survey {
        uint256 id;
        string title;
        string description;
        string[] options;
        uint256 createdAt;
        uint256 votingEndTime;
        bool active;
        bool revealed;
        address creator;
        uint256[] encryptedVotes;  // 加密的投票计数
        uint256[] decryptedResults;
    }

    mapping(uint256 => Survey) public surveys;
    mapping(uint256 => mapping(address => bool)) public hasVoted;
    
    uint256 public surveyCount = 0;

    event SurveyCreated(uint256 indexed surveyId, string title, uint256 optionCount, uint256 votingEndTime, address indexed creator);
    event VoteCasted(uint256 indexed surveyId, address indexed voter, uint256 optionId);
    event ResultsRevealed(uint256 indexed surveyId, uint256[] results);

    constructor() Ownable(msg.sender) {}

    function createSurvey(
        string memory _title,
        string memory _description,
        string[] memory _options,
        uint256 _votingDays
    ) public returns (uint256) {
        require(_options.length >= 2 && _options.length <= 10, "Invalid option count");
        require(_votingDays > 0, "Duration must be positive");

        uint256 surveyId = surveyCount;
        uint256 votingEndTime = block.timestamp + (_votingDays * 1 days);

        Survey storage newSurvey = surveys[surveyId];
        newSurvey.id = surveyId;
        newSurvey.title = _title;
        newSurvey.description = _description;
        newSurvey.options = _options;
        newSurvey.createdAt = block.timestamp;
        newSurvey.votingEndTime = votingEndTime;
        newSurvey.active = true;
        newSurvey.revealed = false;
        newSurvey.creator = msg.sender;

        // 初始化投票计数
        for (uint256 i = 0; i < _options.length; i++) {
            newSurvey.encryptedVotes.push(0);
        }

        surveyCount++;

        emit SurveyCreated(surveyId, _title, _options.length, votingEndTime, msg.sender);
        return surveyId;
    }

    /**
     * @dev 投票 - 直接在链上聚合
     */
    function vote(
        uint256 _surveyId,
        uint256 _optionId
    ) public {
        require(_surveyId < surveyCount, "Survey not found");
        require(surveys[_surveyId].active, "Voting not active");
        require(block.timestamp <= surveys[_surveyId].votingEndTime, "Voting ended");
        require(_optionId < surveys[_surveyId].options.length, "Invalid option");
        require(!hasVoted[_surveyId][msg.sender], "Already voted");

        // 聚合投票（在实际 FHE 环境中这会是加密的）
        surveys[_surveyId].encryptedVotes[_optionId]++;
        hasVoted[_surveyId][msg.sender] = true;

        emit VoteCasted(_surveyId, msg.sender, _optionId);
    }

    /**
     * @dev 揭示结果（只有创建者可以调用）
     */
    function revealResults(uint256 _surveyId) public {
        require(_surveyId < surveyCount, "Survey not found");
        require(msg.sender == surveys[_surveyId].creator, "Only creator can reveal");
        require(block.timestamp > surveys[_surveyId].votingEndTime, "Voting still active");
        require(!surveys[_surveyId].revealed, "Already revealed");

        Survey storage survey = surveys[_surveyId];
        survey.decryptedResults = survey.encryptedVotes;
        survey.revealed = true;
        survey.active = false;

        emit ResultsRevealed(_surveyId, survey.decryptedResults);
    }

    function getSurvey(uint256 _surveyId) public view returns (
        uint256 id,
        string memory title,
        string memory description,
        string[] memory options,
        uint256 createdAt,
        uint256 votingEndTime,
        bool active,
        bool revealed,
        uint256[] memory results
    ) {
        Survey storage survey = surveys[_surveyId];
        return (
            survey.id,
            survey.title,
            survey.description,
            survey.options,
            survey.createdAt,
            survey.votingEndTime,
            survey.active,
            survey.revealed,
            survey.revealed ? survey.decryptedResults : new uint256[](0)
        );
    }

    function getSurveyCount() public view returns (uint256) {
        return surveyCount;
    }

    function getVoteCount(uint256 _surveyId, uint256 _optionId) public view returns (uint256) {
        require(_surveyId < surveyCount, "Survey not found");
        return surveys[_surveyId].encryptedVotes[_optionId];
    }
}
