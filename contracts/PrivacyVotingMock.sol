// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title PrivacyVotingMock
 * @dev 用于本地测试的模拟版本（不使用真实 FHE）
 */
contract PrivacyVotingMock {
    struct Survey {
        uint256 id;
        string title;
        string description;
        string[] options;
        uint256[] votes;
        uint256 createdAt;
        uint256 votingEndTime;
        bool active;
    }

    mapping(uint256 => Survey) public surveys;
    mapping(uint256 => mapping(address => bool)) public hasVoted;
    uint256 public surveyCount = 0;

    event SurveyCreated(uint256 indexed surveyId, string title, uint256 optionCount);
    event VoteCast(uint256 indexed surveyId, address indexed voter, uint256 optionId);

    function createSurvey(
        string memory _title,
        string memory _description,
        string[] memory _options,
        uint256 _votingDays
    ) public {
        require(_options.length >= 2, "At least 2 options required");
        require(_options.length <= 10, "Max 10 options allowed");

        uint256 surveyId = surveyCount;
        Survey storage newSurvey = surveys[surveyId];

        newSurvey.id = surveyId;
        newSurvey.title = _title;
        newSurvey.description = _description;
        newSurvey.options = _options;
        newSurvey.createdAt = block.timestamp;
        newSurvey.votingEndTime = block.timestamp + (_votingDays * 1 days);
        newSurvey.active = true;

        // 初始化投票计数
        for (uint256 i = 0; i < _options.length; i++) {
            newSurvey.votes.push(0);
        }

        surveyCount++;

        emit SurveyCreated(surveyId, _title, _options.length);
    }

    function castVote(
        uint256 _surveyId,
        uint256 _optionId
    ) public {
        require(_surveyId < surveyCount, "Survey does not exist");
        require(_optionId < surveys[_surveyId].options.length, "Invalid option");
        require(!hasVoted[_surveyId][msg.sender], "Already voted");

        Survey storage survey = surveys[_surveyId];
        require(survey.active, "Survey is closed");
        require(block.timestamp < survey.votingEndTime, "Voting period ended");

        hasVoted[_surveyId][msg.sender] = true;
        survey.votes[_optionId]++;

        emit VoteCast(_surveyId, msg.sender, _optionId);
    }

    function getSurvey(uint256 _surveyId) public view returns (
        uint256 id,
        string memory title,
        string memory description,
        string[] memory options,
        uint256[] memory votes,
        bool active
    ) {
        require(_surveyId < surveyCount, "Survey does not exist");
        Survey storage survey = surveys[_surveyId];

        return (
            survey.id,
            survey.title,
            survey.description,
            survey.options,
            survey.votes,
            survey.active
        );
    }

    function getSurveyCount() public view returns (uint256) {
        return surveyCount;
    }
}
