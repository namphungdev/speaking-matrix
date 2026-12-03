using SpeakingMatrix.Domain.Entities;

namespace SpeakingMatrix.Domain.Auth.interfaces
{
    public interface IJwtTokenGenerator
    {
        public string GenerateToken(User user);
        public string GenerateRefreshToken(User user);
    }
}
