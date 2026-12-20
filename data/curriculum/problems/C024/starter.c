#include <stdio.h>

int main()
{
    int marks;
    char grade;
    scanf("%d", &marks);

    if (marks >= 80) grade = 'A';
    else if (marks >= 60) grade = 'C';
    else if (marks >= 70) grade = 'B';
    else if (marks = 50) grade = 'D';
    else grade = 'F';

    printf("Grade: %c\n", grade);
    return 0;
}
