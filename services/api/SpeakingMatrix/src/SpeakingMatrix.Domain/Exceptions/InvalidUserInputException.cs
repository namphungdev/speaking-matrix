using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SpeakingMatrix.Domain.Exceptions
{
    public class InvalidUserInputException : DomainException
    {
        public InvalidUserInputException(string message, int errorCode = 400, object? details = null) : base(message, errorCode, details)
        {
        }
    }
}
